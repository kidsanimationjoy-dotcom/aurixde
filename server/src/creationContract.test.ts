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


const validMobileGraphicsProfile = {
  platform: "mobile",
  renderer: "mobile",
  quality: "high",
  shadows: "medium",
  antiAliasing: "fxaa",
  textureQuality: "high",
  renderScale: 0.9,
  targetFps: 60
};

test("accepts a bounded graphics profile and requires player approval", () => {
  const result = validateCreationDraft({
    ...validDraft,
    kind: "graphics_profile",
    graphicsProfile: validMobileGraphicsProfile
  });
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.draft.requiresApproval, true);
    assert.deepEqual(result.draft.graphicsProfile, validMobileGraphicsProfile);
  }
});

test("graphics profiles reject unsafe or incompatible settings", () => {
  const base = { ...validDraft, kind: "graphics_profile", graphicsProfile: validMobileGraphicsProfile };
  assert.equal(validateCreationDraft({
    ...base,
    graphicsProfile: { ...validMobileGraphicsProfile, renderer: "forward_plus" }
  }).ok, false);
  assert.equal(validateCreationDraft({
    ...base,
    graphicsProfile: { ...validMobileGraphicsProfile, renderScale: 1.5 }
  }).ok, false);
  assert.equal(validateCreationDraft({
    ...base,
    graphicsProfile: { ...validMobileGraphicsProfile, targetFps: 144 }
  }).ok, false);
  assert.equal(validateCreationDraft({
    ...base,
    graphicsProfile: { ...validMobileGraphicsProfile, shader: "arbitrary source" }
  }).ok, false);
  assert.equal(validateCreationDraft({
    ...validDraft,
    graphicsProfile: validMobileGraphicsProfile
  }).ok, false);
});


test("workspace change drafts require a validated isolated file set", () => {
  const workspaceChange = {
    title: "New status panel",
    summary: "Adds a small reviewable UI helper.",
    files: [{
      path: "game/scripts/aurix_generated/status_panel.gd",
      content: "extends RefCounted\nfunc feature_title() -> String:\n\treturn \"Status Panel\"\nfunc feature_description() -> String:\n\treturn \"A safe UI preview.\"\nfunc build_preview() -> Control:\n\treturn Control.new()\n"
    }]
  };
  const valid = validateCreationDraft({
    ...validDraft,
    kind: "workspace_change",
    workspaceChange,
    requiresApproval: true
  });
  assert.equal(valid.ok, true);
  if (valid.ok) assert.deepEqual(valid.draft.workspaceChange, workspaceChange);

  assert.equal(validateCreationDraft({
    ...validDraft,
    kind: "workspace_change",
    workspaceChange: {
      ...workspaceChange,
      files: [{ ...workspaceChange.files[0], path: "game/scripts/main.gd" }]
    }
  }).ok, false);
  assert.equal(validateCreationDraft({
    ...validDraft,
    workspaceChange
  }).ok, false);
});
