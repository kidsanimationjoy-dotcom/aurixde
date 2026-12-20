import test from "node:test";
import assert from "node:assert/strict";
import { FalAssetGateway } from "./falAssets.js";

test("fal asset generation remains disabled without explicit configuration", async () => {
  const gateway = new FalAssetGateway({ enabled: false, apiKey: "" });
  const result = await gateway.submit("player-1", "model3d", "A colorful original fantasy tree.");
  assert.equal(result.ok, false);
  assert.equal(gateway.status().model3d, false);
});

test("fal gateway queues an approved text-to-3D job and restricts job ownership", async () => {
  let submittedUrl = "";
  let submittedHeaders: HeadersInit | undefined;
  const gateway = new FalAssetGateway({ enabled: true, apiKey: "test-key" }, async (url, init) => {
    submittedUrl = String(url);
    submittedHeaders = init?.headers;
    return new Response(JSON.stringify({
      request_id: "request-123",
      status_url: "https://queue.fal.run/tripo3d/h3.1/requests/request-123/status",
      response_url: "https://queue.fal.run/tripo3d/h3.1/requests/request-123"
    }), { status: 200, headers: { "Content-Type": "application/json" } });
  });
  const result = await gateway.submit("player-1", "model3d", "A colorful original floating garden island.", 1000);
  assert.equal(result.ok, true);
  assert.equal(submittedUrl, "https://queue.fal.run/tripo3d/h3.1/text-to-3d");
  assert.equal((submittedHeaders as Record<string, string>).Authorization, "Key test-key");
  if (!result.ok) return;
  const denied = await gateway.getStatus("player-2", result.jobId);
  assert.equal(denied.ok, false);
});

test("fal gateway blocks unsafe prompts and unapproved models", async () => {
  const gateway = new FalAssetGateway({
    enabled: true,
    apiKey: "test-key",
    model3dModel: "unapproved/model"
  }, async () => new Response("{}", { status: 200 }));
  const unsafe = await gateway.submit("player-1", "model3d", "Create a weapon prop.");
  const unapproved = await gateway.submit("player-1", "model3d", "A colorful original garden statue.");
  assert.equal(unsafe.ok, false);
  assert.equal(unapproved.ok, false);
});
