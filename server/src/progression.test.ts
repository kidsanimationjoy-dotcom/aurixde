import test from "node:test";
import assert from "node:assert/strict";
import { ProgressionService, rankTier } from "./progression.js";

test("match rewards are fixed, deterministic and update rank progression", () => {
  const service = new ProgressionService();
  service.getOrCreate("p1", "Player One", 1000);
  const profile = service.awardMatch("p1", "Player One", 1, true, 2000);
  assert.equal(profile.xp, 75);
  assert.equal(profile.rankPoints, 30);
  assert.equal(profile.hCoins, 50);
  assert.equal(profile.matchesPlayed, 1);
  assert.equal(profile.wins, 1);
  assert.equal(profile.rankTier, "Bronze");
});

test("tournament rewards are credited to the server-side H-Coins ledger", () => {
  const service = new ProgressionService();
  service.getOrCreate("p2", "Creator");
  const profile = service.creditTournament("p2", 120);
  assert.equal(profile?.hCoins, 120);
  const entries = service.transactions("p2");
  assert.equal(entries.length, 1);
  assert.equal(entries[0].reason, "tournament-reward");
});

test("rank tiers are based on accumulated rank points", () => {
  assert.equal(rankTier(0), "Bronze");
  assert.equal(rankTier(500), "Silver");
  assert.equal(rankTier(1200), "Gold");
  assert.equal(rankTier(2500), "Platinum");
  assert.equal(rankTier(5000), "Diamond");
  assert.equal(rankTier(9000), "Champion");
});

test("match rewards create and persist a new player profile", () => {
  const service = new ProgressionService();
  const profile = service.awardMatch("new-player", "New Player", 4, false, 5000);
  assert.equal(profile.matchesPlayed, 1);
  assert.equal(profile.hCoins, 5);
  assert.equal(service.getProfile("new-player")?.matchesPlayed, 1);
});

test("H-Coins debit refuses overdrafts and records evolution spending", () => {
  const service = new ProgressionService(); service.getOrCreate("evolver");
  assert.equal(service.debit("evolver", 100), false);
  service.awardMatch("evolver", "Evolver", 1, true);
  service.awardMatch("evolver", "Evolver", 1, true);
  assert.equal(service.debit("evolver", 100), true);
  assert.equal(service.getProfile("evolver")?.hCoins, 0);
  assert.equal(service.transactions("evolver").at(-1)?.amount, -100);
  assert.equal(service.transactions("evolver").at(-1)?.reason, "aurix-evolution");
});

test("competitive reward credits are idempotent per player and event", () => {
  const service = new ProgressionService();
  service.getOrCreate("rewarded-player", "Player");
  const first = service.creditCompetitiveReward("rewarded-player", "match-123", 150, "match-reward", 1000);
  const duplicate = service.creditCompetitiveReward("rewarded-player", "match-123", 150, "match-reward", 2000);
  assert.equal(first?.credited, true);
  assert.equal(first?.profile.hCoins, 150);
  assert.equal(duplicate?.credited, false);
  assert.equal(duplicate?.profile.hCoins, 150);
  assert.equal(service.transactions("rewarded-player").length, 1);
});

test("competitive reward event IDs are isolated between players and reward types", () => {
  const service = new ProgressionService();
  service.getOrCreate("p1");
  service.getOrCreate("p2");
  assert.equal(service.creditCompetitiveReward("p1", "event-1", 30, "match-reward")?.credited, true);
  assert.equal(service.creditCompetitiveReward("p2", "event-1", 30, "match-reward")?.credited, true);
  assert.equal(service.creditCompetitiveReward("p1", "event-1", 75, "tournament-reward")?.credited, true);
  assert.equal(service.getProfile("p1")?.hCoins, 105);
  assert.equal(service.getProfile("p2")?.hCoins, 30);
});

test("competitive reward credits reject invalid values and unknown players", () => {
  const service = new ProgressionService();
  service.getOrCreate("p1");
  assert.equal(service.creditCompetitiveReward("p1", "event", -1, "match-reward"), null);
  assert.equal(service.creditCompetitiveReward("p1", "", 10, "match-reward"), null);
  assert.equal(service.creditCompetitiveReward("missing", "event", 10, "match-reward"), null);
  assert.equal(service.getProfile("p1")?.hCoins, 0);
});

test("match settlement uses the server-calculated H-Coin reward", () => {
  const service = new ProgressionService();
  service.getOrCreate("match-player", "Player");
  const profile = service.awardMatch("match-player", "Player", 1, true, 1000, {
    eventId: "room-ABC123",
    hCoinReward: 150
  });
  assert.equal(profile.hCoins, 150);
  assert.equal(service.transactions("match-player").length, 1);
  assert.equal(service.transactions("match-player")[0].reason, "match-reward");
});
