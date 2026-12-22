import test from "node:test";
import assert from "node:assert/strict";
import { orchestrateRoomCreation, parseAurixTaskPlan, type AurixOrchestratorGateway } from "./aurixOrchestrator.js";

const plan = JSON.stringify({
  objective: "Create a peaceful floating garden room concept.",
  steps: ["Choose a clear layout", "Define accessible paths", "Set a calm visual palette"],
  acceptanceCriteria: ["The room has a readable layout", "The proposal stays within the active room"],
  riskChecks: ["Keep mobile scene complexity bounded"]
});
const draft = JSON.stringify({
  kind: "peaceful_environment",
  title: "Sky Garden",
  description: "A calm floating garden with broad paths, soft lighting and clear gathering spaces.",
  tags: ["floating garden", "soft lighting"],
  requiresApproval: true
});
const review = JSON.stringify({ approved: true, issues: [] });

function fakeGateway(responses: string[]): AurixOrchestratorGateway & { calls: Array<{ specialist?: string; fast?: boolean; messages?: unknown }> } {
  const calls: Array<{ specialist?: string; fast?: boolean; messages?: unknown }> = [];
  return {
    calls,
    async chat(_playerId, messages, _now, specialist, fast) {
      calls.push({ specialist, fast, messages });
      const next = responses.shift();
      if (!next) return { ok: false, error: "Unexpected provider call." };
      return { ok: true, content: next, provider: "test-provider", model: "test-model", specialist: specialist ?? "general" };
    }
  };
}

test("AURIX plans, creates and reviews a room draft through one orchestrated flow", async () => {
  const gateway = fakeGateway([plan, draft, review]);
  const result = await orchestrateRoomCreation(gateway, "player-1", "peaceful_environment", "Make a floating garden.", 3, 1000);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.plan.steps.length, 3);
  assert.equal(result.draft.title, "Sky Garden");
  assert.equal(result.repaired, false);
  assert.deepEqual(result.providers, ["test-provider"]);
  assert.equal(gateway.calls.length, 3);
  assert.deepEqual(gateway.calls.map(call => call.specialist), ["general", "world", "general"]);
  assert.ok(gateway.calls.every(call => call.fast === true));
});

test("AURIX repairs one malformed generated draft before quality review", async () => {
  const gateway = fakeGateway([plan, "{not valid json", draft, review]);
  const result = await orchestrateRoomCreation(gateway, "player-2", "peaceful_environment", "Make a floating garden.", 3, 2000);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.repaired, true);
  assert.equal(gateway.calls.length, 4);
});

test("AURIX applies one reviewer-requested repair and still validates the typed draft", async () => {
  const improvedDraft = JSON.stringify({
    kind: "peaceful_environment",
    title: "Sky Garden",
    description: "A peaceful floating garden with wide accessible paths, low-detail foliage clusters and a central social deck.",
    tags: ["accessible paths", "low-detail foliage"],
    requiresApproval: true
  });
  const gateway = fakeGateway([
    plan,
    draft,
    JSON.stringify({ approved: false, issues: ["Clarify accessible paths and mobile scene complexity."] }),
    improvedDraft,
    review
  ]);
  const result = await orchestrateRoomCreation(gateway, "player-3", "peaceful_environment", "Make a floating garden.", 3, 3000);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.repaired, true);
  assert.match(result.draft.description, /accessible paths/i);
  assert.equal(gateway.calls.length, 5);
});

test("AURIX rejects invalid plans before asking the creation agent", async () => {
  const gateway = fakeGateway([JSON.stringify({ objective: "Incomplete", steps: [], acceptanceCriteria: [], riskChecks: [] })]);
  const result = await orchestrateRoomCreation(gateway, "player-4", "peaceful_environment", "Make a garden.", 3, 4000);
  assert.equal(result.ok, false);
  assert.equal(gateway.calls.length, 1);
});

test("AURIX task plan parser rejects extra-long and malformed plans", () => {
  assert.equal(parseAurixTaskPlan("[]"), null);
  assert.equal(parseAurixTaskPlan(JSON.stringify({
    objective: "x".repeat(501),
    steps: ["1", "2", "3"],
    acceptanceCriteria: ["1", "2"],
    riskChecks: ["1"]
  })), null);
});

test("AURIX includes bounded room memory as reference data in planning, generation and review", async () => {
  const gateway = fakeGateway([plan, draft, review]);
  const memory = [
    { category: "decision", content: "Keep paths wide and readable." },
    { category: "todo", content: "Add a central social deck." }
  ];
  const result = await orchestrateRoomCreation(gateway, "player-5", "peaceful_environment", "Make a floating garden.", 3, 5000, memory);
  assert.equal(result.ok, true);
  const captured = gateway.calls.map(call => JSON.stringify(call.messages));
  assert.ok(captured.every(message => message.includes("ROOM MEMORY REFERENCE DATA") || message.includes("Room memory reference data")));
  assert.ok(captured.every(message => message.includes("Keep paths wide and readable.")));
});

test("AURIX receives the selected previous draft when creating a revision", async () => {
  const gateway = fakeGateway([plan, draft, review]);
  const previousDraft = {
    kind: "peaceful_environment" as const,
    title: "Old Garden",
    description: "An earlier garden draft.",
    tags: ["garden"],
    requiresApproval: true as const
  };
  const result = await orchestrateRoomCreation(
    gateway, "player-6", "peaceful_environment", "Make the paths wider.", 3, 6000, [], previousDraft
  );
  assert.equal(result.ok, true);
  const captured = gateway.calls.map(call => JSON.stringify(call.messages));
  assert.ok(captured.every(message => message.includes("PREVIOUS DRAFT TO REVISE") || message.includes("Previous draft reference")));
  assert.ok(captured.some(message => message.includes("Old Garden")));
});


test("AURIX receives expanded GitHub CI diagnostics as repair context", async () => {
  const gateway = fakeGateway([plan, draft, review]);
  const diagnostics = "GODOT_CI_DIAGNOSTIC_PREVIEW_METHOD_MISSING";
  const memory = [{ category: "ci_feedback", content: "x".repeat(240) + diagnostics }];
  const result = await orchestrateRoomCreation(
    gateway, "player-ci", "peaceful_environment", "Revise the room proposal.", 3, 7000, memory
  );
  assert.equal(result.ok, true);
  const captured = gateway.calls.map(call => JSON.stringify(call.messages));
  assert.ok(captured.every(message => message.includes("CI FAILURE CONTEXT")));
  assert.ok(captured.every(message => message.includes(diagnostics)));
});
