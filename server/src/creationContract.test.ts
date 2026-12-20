import test from "node:test";
import assert from "node:assert/strict";
import { validateCreationDraft } from "./creationContract.js";

const validDraft = {
  kind: "peaceful_environment",
  title: "Floating Garden",
  description: "A calm island with walking paths, gardens and soft lighting.",
  tags: ["nature", "calm"]
};

test("accepts a bounded peaceful environment draft and requires approval", () => {
  const result = validateCreationDraft(validDraft);
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.draft.requiresApproval, true);
    assert.equal(result.draft.kind, "peaceful_environment");
    assert.deepEqual(result.draft.tags, ["nature", "calm"]);
  }
});

test("rejects unsupported creation types", () => {
  const result = validateCreationDraft({ ...validDraft, kind: "unknown_type" });
  assert.equal(result.ok, false);
});

test("rejects oversized descriptions and tag collections", () => {
  assert.equal(validateCreationDraft({ ...validDraft, description: "x".repeat(1201) }).ok, false);
  assert.equal(validateCreationDraft({ ...validDraft, tags: Array(9).fill("tag") }).ok, false);
});

test("code previews require bounded source and cannot be attached to other draft kinds", () => {
  const missingCode = validateCreationDraft({ ...validDraft, kind: "code_preview" });
  assert.equal(missingCode.ok, false);

  const oversizedCode = validateCreationDraft({
    ...validDraft,
    kind: "code_preview",
    code: "x".repeat(8001)
  });
  assert.equal(oversizedCode.ok, false);

  const codeOnVisualDraft = validateCreationDraft({ ...validDraft, code: "print('hello')" });
  assert.equal(codeOnVisualDraft.ok, false);

  const validCode = validateCreationDraft({
    ...validDraft,
    kind: "code_preview",
    code: "extends Node\nfunc _ready():\n    print(\"Hello HACKATHON\")"
  });
  assert.equal(validCode.ok, true);
});

test("rejects malformed drafts and invalid tags", () => {
  assert.equal(validateCreationDraft(null).ok, false);
  assert.equal(validateCreationDraft({ ...validDraft, tags: [""] }).ok, false);
  assert.equal(validateCreationDraft({ ...validDraft, title: " ".repeat(3) }).ok, false);
});
