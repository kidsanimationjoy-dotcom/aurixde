import { createSign } from "node:crypto";
import { validateAurixWorkspaceChange, type AurixWorkspaceChange } from "./aurixWorkspace.js";

export interface AurixGitHubConfig {
  appId: string;
  installationId: string;
  privateKey: string;
  owner: string;
  repository: string;
  baseBranch?: string;
}

type FetchLike = (input: string | URL | Request, init?: RequestInit) => Promise<Response>;

export interface AurixPullRequestResult {
  number: number;
  url: string;
  branch: string;
  reused: boolean;
}

function base64Url(value: string | Buffer): string {
  return Buffer.from(value).toString("base64url");
}

function makeAppJwt(appId: string, privateKey: string, now = Date.now()): string {
  const issuedAt = Math.floor(now / 1000) - 30;
  const header = base64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = base64Url(JSON.stringify({ iss: appId, iat: issuedAt, exp: issuedAt + 540 }));
  const unsigned = header + "." + payload;
  const signer = createSign("RSA-SHA256");
  signer.update(unsigned);
  signer.end();
  return unsigned + "." + signer.sign(privateKey).toString("base64url");
}

function safeIdentifier(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 40);
}

function sanitizeDiagnostic(value: string): string {
  return value
    .replace(/-----BEGIN [A-Z ]*PRIVATE KEY-----[\\s\\S]*?-----END [A-Z ]*PRIVATE KEY-----/g, "[REDACTED PRIVATE KEY]")
    .replace(/\\b(?:gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9_-]{20,}|xox[baprs]-[A-Za-z0-9-]{10,})\\b/g, "[REDACTED TOKEN]")
    .slice(0, 1200);
}

export class AurixGitHubWorkspace {
  private readonly config: Required<AurixGitHubConfig>;
  private readonly fetcher: FetchLike;
  private cachedToken = "";
  private tokenExpiresAt = 0;

  constructor(config: AurixGitHubConfig, fetcher: FetchLike = fetch) {
    if (!/^\d+$/.test(config.appId) || !/^\d+$/.test(config.installationId) ||
        !/^[A-Za-z0-9-]+$/.test(config.owner) || !/^[A-Za-z0-9_.-]+$/.test(config.repository) ||
        !config.privateKey.includes("PRIVATE KEY")) {
      throw new Error("Invalid GitHub App workspace configuration.");
    }
    this.config = {
      ...config,
      baseBranch: config.baseBranch ?? "main"
    };
    this.fetcher = fetcher;
  }

  status() {
    return {
      enabled: true,
      repository: this.config.owner + "/" + this.config.repository,
      baseBranch: this.config.baseBranch,
      mode: "draft-pull-requests"
    };
  }

  private async jsonRequest(path: string, method: string, token: string, body?: unknown): Promise<Record<string, unknown>> {
    const response = await this.fetcher("https://api.github.com" + path, {
      method,
      headers: {
        Authorization: "Bearer " + token,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "Content-Type": "application/json"
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(20_000)
    });
    if (!response.ok) throw new Error("GitHub workspace request failed (" + response.status + ").");
    const data: unknown = await response.json();
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw new Error("GitHub workspace returned an invalid response.");
    }
    return data as Record<string, unknown>;
  }

  private async installationToken(): Promise<string> {
    if (this.cachedToken && this.tokenExpiresAt > Date.now() + 60_000) return this.cachedToken;
    const jwt = makeAppJwt(this.config.appId, this.config.privateKey);
    const response = await this.fetcher(
      "https://api.github.com/app/installations/" + this.config.installationId + "/access_tokens",
      {
        method: "POST",
        headers: {
          Authorization: "Bearer " + jwt,
          Accept: "application/vnd.github+json",
          "X-GitHub-Api-Version": "2022-11-28"
        },
        signal: AbortSignal.timeout(20_000)
      }
    );
    if (!response.ok) throw new Error("GitHub App installation authorization failed (" + response.status + ").");
    const data: unknown = await response.json();
    if (!data || typeof data !== "object" || typeof (data as Record<string, unknown>).token !== "string") {
      throw new Error("GitHub App did not return an installation token.");
    }
    const token = String((data as Record<string, unknown>).token);
    const expiresAt = Date.parse(String((data as Record<string, unknown>).expires_at ?? ""));
    if (!Number.isFinite(expiresAt)) throw new Error("GitHub App returned an invalid token expiry.");
    this.cachedToken = token;
    this.tokenExpiresAt = expiresAt;
    return token;
  }

  async getPullRequestChecks(number: number, requestId: string): Promise<{
    number: number;
    url: string;
    branch: string;
    status: "pending" | "success" | "failure" | "unknown";
    checks: Array<{ name: string; status: string; conclusion: string; summary: string }>;
  }> {
    if (!Number.isInteger(number) || number < 1) throw new Error("A valid AURIX pull request number is required.");
    const key = safeIdentifier(requestId);
    if (!key) throw new Error("A valid workspace request ID is required.");
    const token = await this.installationToken();
    const root = "/repos/" + this.config.owner + "/" + this.config.repository;
    const expectedBranch = "aurix/workspace-" + key;
    const pull = await this.jsonRequest(root + "/pulls/" + number, "GET", token);
    const head = pull.head as Record<string, unknown> | undefined;
    if (head?.ref !== expectedBranch || typeof head.sha !== "string") {
      throw new Error("The pull request does not belong to this AURIX workspace draft.");
    }
    const checksResponse = await this.jsonRequest(root + "/commits/" + head.sha + "/check-runs?per_page=100", "GET", token);
    const runs = Array.isArray(checksResponse.check_runs) ? checksResponse.check_runs : [];
    const checks = runs.filter((run): run is Record<string, unknown> => !!run && typeof run === "object")
      .map(run => {
        const output = run.output && typeof run.output === "object" ? run.output as Record<string, unknown> : {};
        return {
          name: typeof run.name === "string" ? run.name.slice(0, 120) : "Unnamed check",
          status: typeof run.status === "string" ? run.status : "unknown",
          conclusion: typeof run.conclusion === "string" ? run.conclusion : "",
          summary: sanitizeDiagnostic(String(output.summary ?? output.title ?? ""))
        };
      });
    let status: "pending" | "success" | "failure" | "unknown" = "unknown";
    if (checks.length > 0) {
      if (checks.some(check => check.status !== "completed")) status = "pending";
      else if (checks.some(check => !["success", "neutral", "skipped"].includes(check.conclusion))) status = "failure";
      else status = "success";
    }
    return {
      number,
      url: typeof pull.html_url === "string" ? pull.html_url : "",
      branch: expectedBranch,
      status,
      checks
    };
  }

  async updateDraftPullRequest(input: unknown, number: number, branchDraftId: string): Promise<AurixPullRequestResult> {
    const validated = validateAurixWorkspaceChange(input);
    if (!validated.ok) throw new Error(validated.error);
    if (!Number.isInteger(number) || number < 1) throw new Error("A valid AURIX pull request number is required.");
    const key = safeIdentifier(branchDraftId);
    if (!key) throw new Error("A valid workspace request ID is required.");
    const token = await this.installationToken();
    const root = "/repos/" + this.config.owner + "/" + this.config.repository;
    const branch = "aurix/workspace-" + key;
    const pull = await this.jsonRequest(root + "/pulls/" + number, "GET", token);
    const head = pull.head as Record<string, unknown> | undefined;
    if (head?.ref !== branch || typeof head.sha !== "string") {
      throw new Error("The pull request does not belong to this AURIX workspace draft.");
    }
    const headSha = head.sha;
    const headCommit = await this.jsonRequest(root + "/git/commits/" + headSha, "GET", token);
    const baseTreeSha = (headCommit.tree as Record<string, unknown> | undefined)?.sha;
    if (typeof baseTreeSha !== "string") throw new Error("GitHub pull request tree could not be resolved.");

    const treeEntries = [];
    for (const file of validated.change.files) {
      const path = file.path.split("/").map(encodeURIComponent).join("/");
      const check = await this.fetcher("https://api.github.com" + root + "/contents/" + path + "?ref=" + encodeURIComponent(branch), {
        method: "GET",
        headers: { Authorization: "Bearer " + token, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" },
        signal: AbortSignal.timeout(20_000)
      });
      if (!check.ok && check.status !== 404) throw new Error("GitHub could not verify a generated workspace file.");
      const blob = await this.jsonRequest(root + "/git/blobs", "POST", token, { content: file.content, encoding: "utf-8" });
      if (typeof blob.sha !== "string") throw new Error("GitHub did not create a revised source blob.");
      treeEntries.push({ path: file.path, mode: "100644", type: "blob", sha: blob.sha });
    }
    const tree = await this.jsonRequest(root + "/git/trees", "POST", token, { base_tree: baseTreeSha, tree: treeEntries });
    if (typeof tree.sha !== "string") throw new Error("GitHub did not create the revised workspace tree.");
    const commit = await this.jsonRequest(root + "/git/commits", "POST", token, {
      message: "AURIX: revise " + validated.change.title,
      tree: tree.sha,
      parents: [headSha]
    });
    if (typeof commit.sha !== "string") throw new Error("GitHub did not create the revised workspace commit.");
    await this.jsonRequest(root + "/git/refs/heads/" + encodeURIComponent(branch), "PATCH", token, {
      sha: commit.sha,
      force: false
    });
    return {
      number,
      url: typeof pull.html_url === "string" ? pull.html_url : "",
      branch,
      reused: true
    };
  }

  async createDraftPullRequest(input: unknown, requestId: string): Promise<AurixPullRequestResult> {
    const validated = validateAurixWorkspaceChange(input);
    if (!validated.ok) throw new Error(validated.error);
    const key = safeIdentifier(requestId);
    if (!key) throw new Error("A valid workspace request ID is required.");
    const token = await this.installationToken();
    const root = "/repos/" + this.config.owner + "/" + this.config.repository;
    const branch = "aurix/workspace-" + key;

    const existingResponse = await this.fetcher(
      "https://api.github.com" + root + "/pulls?state=open&head=" + encodeURIComponent(this.config.owner + ":" + branch),
      {
        method: "GET",
        headers: { Authorization: "Bearer " + token, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" },
        signal: AbortSignal.timeout(20_000)
      }
    );
    if (!existingResponse.ok) throw new Error("GitHub could not check for an existing AURIX pull request (" + existingResponse.status + ").");
    const existingData: unknown = await existingResponse.json();
    if (Array.isArray(existingData) && existingData.length > 0 && typeof existingData[0] === "object" && existingData[0] !== null) {
      const pr = existingData[0] as Record<string, unknown>;
      if (typeof pr.html_url === "string" && typeof pr.number === "number") {
        return { number: pr.number, url: pr.html_url, branch, reused: true };
      }
    }

    const baseRef = await this.jsonRequest(root + "/git/ref/heads/" + encodeURIComponent(this.config.baseBranch), "GET", token);
    const baseSha = (baseRef.object as Record<string, unknown> | undefined)?.sha;
    if (typeof baseSha !== "string") throw new Error("GitHub base branch could not be resolved.");
    const baseCommit = await this.jsonRequest(root + "/git/commits/" + baseSha, "GET", token);
    const baseTreeSha = (baseCommit.tree as Record<string, unknown> | undefined)?.sha;
    if (typeof baseTreeSha !== "string") throw new Error("GitHub base tree could not be resolved.");

    for (const file of validated.change.files) {
      const path = file.path.split("/").map(encodeURIComponent).join("/");
      const check = await this.fetcher("https://api.github.com" + root + "/contents/" + path + "?ref=" + encodeURIComponent(this.config.baseBranch), {
        method: "GET",
        headers: { Authorization: "Bearer " + token, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" },
        signal: AbortSignal.timeout(20_000)
      });
      if (!check.ok && check.status !== 404) {
        throw new Error("GitHub could not verify a generated workspace file path.");
      }
      // Existing files can be revised only within aurix_generated; the resulting
      // draft pull request still requires human review before it can be merged.
    }

    await this.jsonRequest(root + "/git/refs", "POST", token, { ref: "refs/heads/" + branch, sha: baseSha });
    const treeEntries = [];
    for (const file of validated.change.files) {
      const blob = await this.jsonRequest(root + "/git/blobs", "POST", token, { content: file.content, encoding: "utf-8" });
      if (typeof blob.sha !== "string") throw new Error("GitHub did not create a source blob.");
      treeEntries.push({ path: file.path, mode: "100644", type: "blob", sha: blob.sha });
    }
    const tree = await this.jsonRequest(root + "/git/trees", "POST", token, { base_tree: baseTreeSha, tree: treeEntries });
    if (typeof tree.sha !== "string") throw new Error("GitHub did not create the workspace tree.");
    const commit = await this.jsonRequest(root + "/git/commits", "POST", token, {
      message: "AURIX: " + validated.change.title,
      tree: tree.sha,
      parents: [baseSha]
    });
    if (typeof commit.sha !== "string") throw new Error("GitHub did not create the workspace commit.");
    await this.jsonRequest(root + "/git/refs/heads/" + encodeURIComponent(branch), "PATCH", token, {
      sha: commit.sha,
      force: false
    });
    const pull = await this.jsonRequest(root + "/pulls", "POST", token, {
      title: "AURIX: " + validated.change.title,
      head: branch,
      base: this.config.baseBranch,
      draft: true,
      body: [
        "## AURIX generated workspace proposal",
        "",
        validated.change.summary,
        "",
        "Files are confined to the isolated AURIX generated workspace.",
        "This pull request is intentionally a draft. Review the source and CI results before merging.",
        "Generated code has not been executed by AURIX."
      ].join("\n")
    });
    if (typeof pull.number !== "number" || typeof pull.html_url !== "string") {
      throw new Error("GitHub did not return the created pull request.");
    }
    return { number: pull.number, url: pull.html_url, branch, reused: false };
  }
}
