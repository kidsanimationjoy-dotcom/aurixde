import test from "node:test";
import assert from "node:assert/strict";
import { calculateMatchReward, calculateTournamentReward } from "./hCoinRewards.js";

test("duel modes pay distinct win and loss rewards", () => {
  assert.equal(calculateMatchReward("1v1", { outcome: "win", completed: true }), 30);
  assert.equal(calculateMatchReward("1v1", { outcome: "loss", completed: true }), 12);
  assert.equal(calculateMatchReward("2v2", { outcome: "win", completed: true }), 40);
  assert.equal(calculateMatchReward("4v4", { outcome: "loss", completed: true }), 20);
  assert.equal(calculateMatchReward("team-duel", { outcome: "win", completed: true }), 60);
  assert.equal(calculateMatchReward("solo-match", { outcome: "loss", completed: true }), 20);
});

test("Battle Royale rewards are placement based", () => {
  assert.equal(calculateMatchReward("battle-royale", { placement: 1, completed: true }), 150);
  assert.equal(calculateMatchReward("battle-royale", { placement: 3, completed: true }), 80);
  assert.equal(calculateMatchReward("battle-royale", { placement: 8, completed: true }), 40);
  assert.equal(calculateMatchReward("battle-royale", { placement: 30, completed: true }), 20);
});

test("incomplete matches and invalid placements do not earn coins", () => {
  assert.equal(calculateMatchReward("1v1", { outcome: "win", completed: false }), 0);
  assert.equal(calculateMatchReward("battle-royale", { placement: 0, completed: true }), 0);
});

test("AURIX rank multipliers scale rewards without large jumps", () => {
  assert.equal(calculateMatchReward("1v1", { outcome: "win", completed: true }, 6), 37);
  assert.equal(calculateMatchReward("1v1", { outcome: "win", completed: true }, 9), 42);
  assert.equal(calculateMatchReward("battle-royale", { placement: 1, completed: true }, 9), 210);
});

test("tournament placement rewards use the published base schedule", () => {
  assert.equal(calculateTournamentReward("champion"), 1000);
  assert.equal(calculateTournamentReward("runner-up"), 600);
  assert.equal(calculateTournamentReward("third"), 400);
  assert.equal(calculateTournamentReward("top-8"), 200);
  assert.equal(calculateTournamentReward("qualified"), 75);
  assert.equal(calculateTournamentReward("completed"), 30);
  assert.equal(calculateTournamentReward("champion", 9), 1400);
});
