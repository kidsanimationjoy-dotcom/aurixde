import test from "node:test";
import assert from "node:assert/strict";
import { authorizeAurixCreation, getAurixRankPolicy } from "./aurixRankPolicy.js";

test("AURIX unlocks creation categories progressively by rank", () => {
  assert.equal(authorizeAurixCreation("Spark", "peaceful_environment").allowed, true);
  assert.equal(authorizeAurixCreation("Spark", "character_appearance", 0, 3).allowed, true);
  assert.equal(authorizeAurixCreation("Spark", "character_appearance", 0, 4).allowed, false);
  assert.equal(authorizeAurixCreation("Builder", "character_appearance", 0, 5).allowed, true);
  assert.equal(authorizeAurixCreation("Developer", "ui_component").allowed, true);
  assert.equal(authorizeAurixCreation("Developer", "graphics_profile").allowed, false);
  assert.equal(authorizeAurixCreation("Architect", "graphics_profile").allowed, true);
  assert.equal(authorizeAurixCreation("Architect", "code_preview", 2000).allowed, true);
  assert.equal(authorizeAurixCreation("Architect", "code_preview", 2001).allowed, false);
  assert.equal(authorizeAurixCreation("Builder", "workspace_change").allowed, false);
  assert.equal(authorizeAurixCreation("Developer", "workspace_change").allowed, true);
  assert.equal(authorizeAurixCreation("Architect", "workspace_change").allowed, true);
});

test("higher ranks expand room-building depth and code preview limits", () => {
  assert.equal(getAurixRankPolicy("Spark").maxCharacterCosmeticTraits, 3);
  assert.equal(getAurixRankPolicy("Supreme Legendary").maxCharacterCosmeticTraits, 16);
  assert.equal(getAurixRankPolicy("Innovator").canPlanMultiStepRoomBuilds, true);
  assert.equal(getAurixRankPolicy("Heroic").maxCodePreviewChars, 6000);
  assert.equal(getAurixRankPolicy("Elite Heroic").canCreateReusableRoomTemplates, true);
  assert.equal(getAurixRankPolicy("Supreme Legendary").maxCodePreviewChars, 8000);
});

test("no AURIX rank can execute generated code or change global game rules", () => {
  for (const rank of ["Spark", "Builder", "Developer", "Architect", "Innovator", "Heroic", "Elite Heroic", "Legendary", "Supreme Legendary"] as const) {
    const policy = getAurixRankPolicy(rank);
    assert.equal(policy.canRunGeneratedCode, false);
    assert.equal(policy.canChangeGlobalGameRules, false);
  }
});
