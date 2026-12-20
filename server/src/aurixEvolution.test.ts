import test from "node:test";
import assert from "node:assert/strict";
import {
  AURIX_CHALLENGES,
  AurixEvolutionService,
  canEnterWebsiteDivision,
  rankForLevel
} from "./aurixEvolution.js";

test("AURIX rank order places Heroic before Elite Heroic", () => {
  assert.equal(rankForLevel(6), "Heroic");
  assert.equal(rankForLevel(7), "Elite Heroic");
  assert.equal(rankForLevel(8), "Legendary");
  assert.equal(rankForLevel(9), "Supreme Legendary");
});

test("players begin at Spark and only verified passing challenges advance them", () => {
  const evolution = new AurixEvolutionService();
  assert.equal(evolution.getProfile("player-1").rank, "Spark");
  const failed = evolution.recordVerifiedAssessment("player-1", {
    challengeId: "builder-landing-page", attemptId: "attempt-1", passed: false, assessedAt: 10
  });
  assert.equal(failed.ok, true);
  if (failed.ok) assert.equal(failed.profile.level, 1);
  const passed = evolution.recordVerifiedAssessment("player-1", {
    challengeId: "builder-landing-page", attemptId: "attempt-2", passed: true, assessedAt: 20
  });
  assert.equal(passed.ok, true);
  if (passed.ok) assert.equal(passed.profile.rank, "Builder");
});

test("Heroic and Elite Heroic require multiple verified advanced passes", () => {
  const evolution = new AurixEvolutionService();
  const sequence = AURIX_CHALLENGES.slice(0, 5);
  let attempt = 0;
  for (const challenge of sequence) {
    const count = challenge.requiredPasses;
    for (let i = 0; i < count; i++) {
      const result = evolution.recordVerifiedAssessment("creator", {
        challengeId: challenge.id, attemptId: `verified-${++attempt}`, passed: true, assessedAt: attempt
      });
      assert.equal(result.ok, true);
    }
  }
  assert.equal(evolution.getProfile("creator").rank, "Heroic");
  const heroic = AURIX_CHALLENGES[5];
  for (let i = 0; i < heroic.requiredPasses; i++) {
    evolution.recordVerifiedAssessment("creator", {
      challengeId: heroic.id, attemptId: `elite-${i}`, passed: true, assessedAt: 100 + i
    });
  }
  assert.equal(evolution.getProfile("creator").rank, "Elite Heroic");
});

test("duplicate attempts and unknown challenges are rejected", () => {
  const evolution = new AurixEvolutionService();
  const assessment = { challengeId: "builder-landing-page", attemptId: "same", passed: true, assessedAt: 1 };
  assert.equal(evolution.recordVerifiedAssessment("p", assessment).ok, true);
  assert.equal(evolution.recordVerifiedAssessment("p", assessment).ok, false);
  assert.equal(evolution.recordVerifiedAssessment("p", {
    ...assessment, challengeId: "fake-challenge", attemptId: "fake"
  }).ok, false);
});

test("website divisions enforce their minimum evolution levels", () => {
  assert.equal(canEnterWebsiteDivision(1, "open"), true);
  assert.equal(canEnterWebsiteDivision(3, "architect"), false);
  assert.equal(canEnterWebsiteDivision(4, "architect"), true);
  assert.equal(canEnterWebsiteDivision(6, "heroic"), true);
  assert.equal(canEnterWebsiteDivision(6, "elite-heroic"), false);
  assert.equal(canEnterWebsiteDivision(9, "supreme-legendary"), true);
});
