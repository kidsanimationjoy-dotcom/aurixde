import test from "node:test";
import assert from "node:assert/strict";
import { TournamentManager } from "./tournaments.js";

test("tournament lifecycle accepts entries, freezes submissions and publishes results", () => {
  const manager = new TournamentManager();
  const start = 1_000_000;
  const tournament = manager.create({
    title: "Creator Sprint",
    brief: "Build a balanced movement ability.",
    mode: "creator",
    startsAt: start,
    durationMinutes: 5,
    maxParticipants: 20,
    rewardCoins: 500
  }, start - 1);
  assert.ok(tournament);
  assert.equal(tournament.status, "scheduled");
  assert.equal(manager.get(tournament.id, start)?.status, "live");
  assert.equal(manager.join(tournament.id, "p1", "Player One", null, start).ok, true);
  const draft = { ability: "dash", cooldown: 8 };
  const submission = manager.submit(tournament.id, "p1", draft, start + 100);
  assert.equal(submission.ok, true);
  const originalHash = submission.ok ? submission.contentHash : "";
  draft.cooldown = 1;
  assert.equal(manager.get(tournament.id, start + 101)?.submissions[0]?.contentHash, originalHash);
  assert.equal(manager.submit(tournament.id, "p1", { ability: "changed" }, start + 200).ok, false);
  assert.equal(manager.get(tournament.id, start + 300_000)?.status, "judging");
  const result = manager.publishResults(tournament.id, [
    { participantId: "p1", place: 1, score: 95, rewardCoins: 500 }
  ], start + 300_001);
  assert.equal(result.ok, true);
  assert.equal(manager.get(tournament.id, start + 300_002)?.status, "completed");
  assert.equal(manager.publishResults(tournament.id, [
    { participantId: "p1", place: 1, score: 95, rewardCoins: 500 }
  ], start + 300_003).ok, true);
  assert.equal(manager.publishResults(tournament.id, [
    { participantId: "p1", place: 1, score: 90, rewardCoins: 500 }
  ], start + 300_004).ok, false);
});

test("tournament submissions require entry and reject oversized content", () => {
  const manager = new TournamentManager();
  const tournament = manager.create({ title: "Test", brief: "Make a test", mode: "creator" });
  assert.ok(tournament);
  assert.equal(manager.submit(tournament.id, "stranger", { code: "x" }).ok, false);
  manager.join(tournament.id, "p1", "Player");
  assert.equal(manager.submit(tournament.id, "p1", "x".repeat(13000)).ok, false);
});

test("tournament validates modes and results", () => {
  const manager = new TournamentManager();
  assert.equal(manager.create({ title: "Bad", brief: "Bad mode", mode: "gambling" }), null);
  const emptyEvent = manager.create({ title: "Empty", brief: "No entries", mode: "creator", durationMinutes: 5 });
  assert.ok(emptyEvent);
  assert.equal(manager.publishResults(emptyEvent.id, [], emptyEvent.endsAt + 1).ok, false);

  const tournament = manager.create({ title: "Open", brief: "Build something", mode: "team-creator", durationMinutes: 5 });
  assert.ok(tournament);
  manager.join(tournament.id, "p1", "Player", "team-a", tournament.startsAt + 1);
  manager.submit(tournament.id, "p1", { design: "arena" }, tournament.startsAt + 2);
  assert.equal(manager.publishResults(tournament.id, [
    { participantId: "p1", place: 1, score: 101, rewardCoins: 0 }
  ], tournament.endsAt + 1).ok, false);
  assert.equal(manager.publishResults(tournament.id, [
    { participantId: "p1", place: 1, score: 90, rewardCoins: 0 }
  ], tournament.endsAt + 1).ok, true);
});

test("tournament entry cards are bound to matching cup types and can be rolled back", () => {
  const manager = new TournamentManager();
  assert.equal(manager.create({
    title: "Wrong Cup", brief: "Open Cup", mode: "creator",
    cupType: "open", entryCardId: "duo-cup-entry-card"
  }), null);
  assert.equal(manager.create({
    title: "Wrong Duo", brief: "Duo Cup", mode: "creator",
    cupType: "duo", entryCardId: "duo-cup-entry-card"
  }), null);
  const openCup = manager.create({
    title: "Open Cup", brief: "Open entry", mode: "creator",
    cupType: "open", entryCardId: "open-cup-entry-card"
  });
  assert.ok(openCup);
  assert.equal(manager.get(openCup.id)?.entryCardId, "open-cup-entry-card");
  const duoCup = manager.create({
    title: "Duo Cup", brief: "Two-player teams", mode: "battle-royale",
    cupType: "duo", entryCardId: "duo-cup-entry-card"
  });
  assert.ok(duoCup);
  assert.equal(manager.join(duoCup.id, "p1", "Player", "team-1").ok, true);
  assert.equal(manager.hasParticipant(duoCup.id, "p1"), true);
  assert.equal(manager.removeParticipant(duoCup.id, "p1"), true);
  assert.equal(manager.hasParticipant(duoCup.id, "p1"), false);
});

test("tournament state survives export and restore with participants, frozen submissions and results", () => {
  const manager = new TournamentManager();
  const start = 2_000_000;
  const event = manager.create({
    title: "Persistence Cup",
    brief: "Build a new arena mechanic.",
    mode: "creator",
    startsAt: start,
    durationMinutes: 5,
    rewardCoins: 250
  }, start - 1);
  assert.ok(event);
  assert.equal(manager.join(event.id, "player-1", "Player One", null, start).ok, true);
  assert.equal(manager.submit(event.id, "player-1", { mechanic: "shield-dash" }, start + 1).ok, true);
  const restored = new TournamentManager();
  restored.restoreState(JSON.parse(JSON.stringify(manager.exportState())));
  const recovered = restored.get(event.id, start + 2);
  assert.ok(recovered);
  assert.equal(recovered.participantCount, 1);
  assert.equal(recovered.submissionCount, 1);
  assert.equal(recovered.submissions[0].contentHash, manager.get(event.id, start + 2)?.submissions[0].contentHash);
  assert.equal(restored.get(event.id, start + 300_001)?.status, "judging");
  assert.equal(restored.publishResults(event.id, [
    { participantId: "player-1", place: 1, score: 92, rewardCoins: 250 }
  ], start + 300_002).ok, true);
  const afterResults = new TournamentManager();
  afterResults.restoreState(JSON.parse(JSON.stringify(restored.exportState())));
  assert.equal(afterResults.get(event.id, start + 300_003)?.status, "completed");
  assert.equal(afterResults.get(event.id, start + 300_003)?.results[0].score, 92);
});
