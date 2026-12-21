import test from "node:test";
import assert from "node:assert/strict";
import { buildAiCreationPrompt, describeCreationDraft, parseAiCreationDraft } from "./aiCreation.js";

test("builds a bounded structured prompt for a room creation", () => {
  const prompt = buildAiCreationPrompt({ kind: "character_appearance", prompt: "A sky explorer with glowing trim" }, 3);
  assert.match(prompt, /ONLY one valid JSON object/);
  assert.match(prompt, /between 1 and 3/);
});

test("rejects empty and oversized player prompts", () => {
  assert.throws(() => buildAiCreationPrompt({ kind: "peaceful_environment", prompt: " " }, 3));
  assert.throws(() => buildAiCreationPrompt({ kind: "peaceful_environment", prompt: "x".repeat(1501) }, 3));
});

test("parses and validates a structured original character proposal", () => {
  const raw = JSON.stringify({ kind: "character_appearance", title: "Sky Explorer", description: "Original explorer outfit with bright trim.", tags: ["visor", "cape", "glow"], requiresApproval: true });
  const result = parseAiCreationDraft(raw, "character_appearance");
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.draft.requiresApproval, true);
    assert.equal(describeCreationDraft(result.draft).includes("Approval required"), true);
  }
});

test("rejects wrong kinds, malformed JSON and unsupported data", () => {
  assert.equal(parseAiCreationDraft("{bad", "peaceful_environment").ok, false);
  assert.equal(parseAiCreationDraft(JSON.stringify({ kind: "code_preview" }), "peaceful_environment").ok, false);
  assert.equal(parseAiCreationDraft(JSON.stringify({ kind: "weapon_design", title: "x" }), "peaceful_environment").ok, false);
});

test("code remains bounded preview text and never becomes executable", () => {
  const result = parseAiCreationDraft(JSON.stringify({
    kind: "code_preview", title: "Room UI draft", description: "A harmless UI mockup.",
    tags: ["interface"], code: "extends Control\nfunc _ready():\n    pass", requiresApproval: true
  }), "code_preview");
  assert.equal(result.ok, true);
  if (result.ok) assert.match(describeCreationDraft(result.draft), /not executable/);
});
