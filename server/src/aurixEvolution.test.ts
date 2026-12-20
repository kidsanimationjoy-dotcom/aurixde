import test from "node:test";
import assert from "node:assert/strict";
import { AURIX_EVOLUTION_COSTS, AurixEvolutionService, canEnterWebsiteDivision, rankForLevel } from "./aurixEvolution.js";
import { ProgressionService } from "./progression.js";

test("rank order places Heroic before Elite Heroic", () => {
  assert.equal(rankForLevel(6), "Heroic");
  assert.equal(rankForLevel(7), "Elite Heroic");
  assert.equal(rankForLevel(8), "Legendary");
  assert.equal(rankForLevel(9), "Supreme Legendary");
});
test("AURIX evolves one rank by spending the required H-Coins", () => {
  const coins = new ProgressionService(); coins.getOrCreate("p1");
  coins.awardMatch("p1", "Player", 1, true); coins.awardMatch("p1", "Player", 1, true);
  const evolution = new AurixEvolutionService();
  const result = evolution.evolveWithCoins("p1", amount => coins.debit("p1", amount), 1000);
  assert.equal(result.ok, true);
  if (result.ok) { assert.equal(result.profile.rank, "Builder"); assert.equal(result.coinsSpent, AURIX_EVOLUTION_COSTS[2]); }
  assert.equal(coins.getProfile("p1")?.hCoins, 0);
  assert.equal(coins.transactions("p1").at(-1)?.reason, "aurix-evolution");
});
test("insufficient H-Coins leave balance and rank unchanged", () => {
  const coins = new ProgressionService(); coins.getOrCreate("p2");
  const evolution = new AurixEvolutionService();
  const result = evolution.evolveWithCoins("p2", amount => coins.debit("p2", amount));
  assert.equal(result.ok, false); assert.equal(evolution.getProfile("p2").rank, "Spark");
  assert.equal(coins.getProfile("p2")?.hCoins, 0);
});
test("website divisions use rank as entry criteria, separate from evolution purchase", () => {
  assert.equal(canEnterWebsiteDivision(3, "architect"), false);
  assert.equal(canEnterWebsiteDivision(4, "architect"), true);
  assert.equal(canEnterWebsiteDivision(6, "heroic"), true);
  assert.equal(canEnterWebsiteDivision(6, "elite-heroic"), false);
  assert.equal(canEnterWebsiteDivision(9, "supreme-legendary"), true);
});
