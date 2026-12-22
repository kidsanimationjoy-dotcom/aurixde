import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { AurixGitHubWorkspace } from "./aurixGithub.js";

function fixture(existingFile = false, checkConclusion = "failure", checkSummary = "GDScript validation reported a preview interface error.") {
  const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const calls: Array<{ url: string; method: string; body?: Record<string, unknown>; headers?: HeadersInit }> = [];
  const fakeFetch = async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    const method = init?.method ?? "GET";
    const body = init?.body ? JSON.parse(String(init.body)) as Record<string, unknown> : undefined;
    const headers = init?.headers;
    calls.push({ url, method, body, headers });
    let payload: Record<string, unknown> = {};
    let status = 200;
    if (url.includes("/app/installations/")) {
      payload = { token: "installation-token", expires_at: new Date(Date.now() + 3600_000).toISOString() };
      status = 201;
    } else if (url.endsWith("/git/ref/heads/main")) {
      payload = { object: { sha: "base-sha" } };
    } else if (url.endsWith("/git/commits/base-sha")) {
      payload = { tree: { sha: "base-tree" } };
    } else if (url.endsWith("/pulls/42")) {
      payload = { number: 42, html_url: "https://github.com/example/game/pull/42", head: { ref: "aurix/workspace-request-123", sha: "pr-sha" } };
    } else if (url.endsWith("/git/commits/pr-sha")) {
      payload = { tree: { sha: "pr-tree" } };
    } else if (url.includes("/check-runs")) {
      payload = { check_runs: [{ name: "Godot validation", status: "completed", conclusion: checkConclusion, output: { summary: checkSummary } }] };
    } else if (url.includes("/contents/")) {
      payload = existingFile ? { name: "status_panel.gd" } : { message: "Not Found" };
      status = existingFile ? 200 : 404;
    } else if (url.endsWith("/git/refs")) {
      payload = { ref: "refs/heads/aurix/workspace-request-123" };
      status = 201;
    } else if (url.endsWith("/git/blobs")) {
      payload = { sha: "blob-sha" };
      status = 201;
    } else if (url.endsWith("/git/trees")) {
      payload = { sha: "tree-sha" };
      status = 201;
    } else if (url.endsWith("/git/commits")) {
      payload = { sha: "commit-sha" };
      status = 201;
    } else if (url.includes("/git/refs/heads/") && method === "PATCH") {
      payload = { ref: "updated" };
    } else if (url.endsWith("/pulls")) {
      payload = { number: 42, html_url: "https://github.com/example/game/pull/42" };
      status = 201;
    }
    return new Response(JSON.stringify(payload), { status, headers: { "Content-Type": "application/json" } });
  };
  const client = new AurixGitHubWorkspace({
    appId: "12345",
    installationId: "67890",
    privateKey: privateKey.export({ type: "pkcs8", format: "pem" }).toString(),
    owner: "example",
    repository: "game",
    baseBranch: "main"
  }, fakeFetch);
  return { client, calls };
}

const change = {
  title: "Add a status panel",
  summary: "Adds an isolated UI helper.",
  files: [{
    path: "game/scripts/aurix_generated/status_panel.gd",
    content: "extends RefCounted\nfunc feature_title() -> String:\n\treturn \"Status Panel\"\nfunc feature_description() -> String:\n\treturn \"A safe UI preview.\"\nfunc build_preview() -> Control:\n\treturn Control.new()\n"
  }]
};

test("creates a draft pull request using a GitHub App installation token", async () => {
  const { client, calls } = fixture();
  const result = await client.createDraftPullRequest(change, "request-123");
  assert.equal(result.number, 42);
  assert.equal(result.url, "https://github.com/example/game/pull/42");
  assert.equal(result.reused, false);
  assert.ok(calls.some(call => call.url.includes("/git/trees") && call.method === "POST"));
  assert.ok(calls.some(call => call.url.endsWith("/pulls") && call.body?.draft === true));
  assert.ok(calls.every(call => !JSON.stringify(call.headers).includes("PRIVATE KEY")));
});

test("rejects invalid workspace changes before making network calls", async () => {
  const { client, calls } = fixture();
  await assert.rejects(() => client.createDraftPullRequest({
    ...change,
    files: [{ ...change.files[0], path: "server/src/server.ts" }]
  }, "invalid-1"));
  assert.equal(calls.length, 0);
});

test("rejects an invalid GitHub App configuration", () => {
  assert.throws(() => new AurixGitHubWorkspace({
    appId: "bad",
    installationId: "1",
    privateKey: "not-a-key",
    owner: "example",
    repository: "game"
  }));
});


test("allows an approved revision to replace a file inside the generated workspace", async () => {
  const { client, calls } = fixture(true);
  const result = await client.createDraftPullRequest(change, "request-update");
  assert.equal(result.number, 42);
  const treeCall = calls.find(call => call.url.endsWith("/git/trees"));
  assert.ok(treeCall);
  assert.equal((treeCall?.body?.tree as Array<{ path: string }>)[0].path, change.files[0].path);
});


test("reads GitHub check status and diagnostic summaries for the matching AURIX branch", async () => {
  const { client } = fixture();
  const result = await client.getPullRequestChecks(42, "request-123");
  assert.equal(result.status, "failure");
  assert.equal(result.checks[0].name, "Godot validation");
  assert.match(result.checks[0].summary, /preview interface error/);
});

test("updates the existing draft pull request branch for an approved workspace revision", async () => {
  const { client, calls } = fixture(true);
  const result = await client.updateDraftPullRequest(change, 42, "request-123");
  assert.equal(result.number, 42);
  assert.equal(result.reused, true);
  assert.ok(calls.some(call => call.url.endsWith("/git/trees") && call.method === "POST"));
  assert.equal(calls.some(call => call.url.endsWith("/pulls") && call.method === "POST"), false);
});


test("redacts common credentials from GitHub CI diagnostics", async () => {
  const leakedToken = "ghp_" + "A".repeat(32);
  const privateKey = "-----BEGIN PRIVATE KEY-----\\nsecret-material\\n-----END PRIVATE KEY-----";
  const { client } = fixture(false, "failure", leakedToken + " " + privateKey);
  const result = await client.getPullRequestChecks(42, "request-123");
  assert.equal(result.status, "failure");
  assert.equal(result.checks[0].summary.includes(leakedToken), false);
  assert.equal(result.checks[0].summary.includes("secret-material"), false);
  assert.match(result.checks[0].summary, /REDACTED/);
});
