import test from "node:test";
import assert from "node:assert/strict";
import { validateAurixWorkspaceChange } from "./aurixWorkspace.js";

const valid = {
  title: "AURIX generated UI widget",
  summary: "Adds an isolated, reviewable UI helper.",
  files: [{
    path: "game/scripts/aurix_generated/status_panel.gd",
    content: "extends RefCounted\n\nfunc feature_title() -> String:\n\treturn \"Status Panel\"\n\nfunc feature_description() -> String:\n\treturn \"A safe UI preview.\"\n\nfunc build_preview() -> Control:\n\tvar panel := PanelContainer.new()\n\treturn panel\n"
  }]
};

test("accepts a small generated script in the isolated workspace", () => {
  const result = validateAurixWorkspaceChange(valid);
  assert.equal(result.ok, true);
  if (result.ok) assert.equal(result.change.files[0].path, valid.files[0].path);
});

test("rejects writes outside the generated workspace", () => {
  for (const path of [
    "game/scripts/main.gd",
    "server/src/server.ts",
    "game/project.godot",
    "game/scenes/aurix_generated/scene.tscn",
    "game/scripts/aurix_generated/../../main.gd",
    "/game/scripts/aurix_generated/panel.gd"
  ]) {
    const result = validateAurixWorkspaceChange({
      ...valid,
      files: [{ ...valid.files[0], path }]
    });
    assert.equal(result.ok, false, path);
  }
});

test("rejects duplicate paths and unknown fields", () => {
  assert.equal(validateAurixWorkspaceChange({
    ...valid,
    files: [valid.files[0], valid.files[0]]
  }).ok, false);
  assert.equal(validateAurixWorkspaceChange({ ...valid, execute: true }).ok, false);
});

test("rejects restricted system, file and network APIs in generated scripts", () => {
  for (const api of ["OS.execute(\"echo no\")", "FileAccess.open(\"user://x\", 0)", "HTTPRequest.new()", "WebSocketPeer.new()", "Node.new()", "Node3D.new()", "Input.is_action_pressed"]) {
    const result = validateAurixWorkspaceChange({
      ...valid,
      files: [{ ...valid.files[0], content: valid.files[0].content.replace("\\treturn panel", "\\t" + api + "\\n\\treturn panel") }]
    });
    assert.equal(result.ok, false, api);
  }
});

test("enforces per-file and total size limits", () => {
  assert.equal(validateAurixWorkspaceChange({
    ...valid,
    files: [{ ...valid.files[0], content: valid.files[0].content + "x".repeat(16_001) }]
  }).ok, false);
  assert.equal(validateAurixWorkspaceChange({
    ...valid,
    files: [0, 1, 2].map(index => ({
      path: `game/scripts/aurix_generated/file_${index}.gd`,
      content: valid.files[0].content + "x".repeat(11_000)
    }))
  }).ok, false);
});

test("rejects malformed and empty file payloads", () => {
  assert.equal(validateAurixWorkspaceChange(null).ok, false);
  assert.equal(validateAurixWorkspaceChange({ ...valid, files: [] }).ok, false);
  assert.equal(validateAurixWorkspaceChange({
    ...valid,
    files: [{ ...valid.files[0], content: " " }]
  }).ok, false);
});


test("requires a preview-only RefCounted script interface", () => {
  const metadata = "\\nfunc feature_title() -> String:\\n\\treturn \"Preview\"\\nfunc feature_description() -> String:\\n\\treturn \"Safe preview\"\\n";
  for (const content of [
    "extends Node" + metadata + "func build_preview() -> Control:\\n\\treturn Control.new()",
    "extends RefCounted\\nfunc _init():\\n\\tpass" + metadata + "func build_preview() -> Control:\\n\\treturn Control.new()",
    "@tool\\nextends RefCounted" + metadata + "func build_preview() -> Control:\\n\\treturn Control.new()",
    "extends RefCounted" + metadata + "func build_preview() -> Control:\\n\\treturn load(\"res://scene.tscn\")"
  ]) {
    assert.equal(validateAurixWorkspaceChange({
      ...valid,
      files: [{ ...valid.files[0], content }]
    }).ok, false);
  }
});
