import { test } from "node:test";
import assert from "node:assert/strict";
import { MatchmakingQueue, matchmakingTarget } from "./matchmaking.js";

const entry = (playerId: string, gameMode: "solo" | "duo" | "squad" = "solo", region = "eu-west", skillRating = 1000, enqueuedAt = 1000) => ({
  playerId, displayName: playerId, gameMode, region, skillRating, enqueuedAt
});

test("queue separates regions and game modes", () => {
  const queue = new MatchmakingQueue();
  queue.enqueue(entry("a"));
  queue.enqueue(entry("b", "solo", "us-east"));
  assert.equal(queue.queueSize("solo", "eu-west"), 1);
  assert.equal(queue.queueSize("solo", "us-east"), 1);
  assert.equal(queue.takeMatch("solo", "eu-west", 2000), null);
});

test("queue prevents duplicate player entries and supports cancellation", () => {
  const queue = new MatchmakingQueue();
  assert.equal(queue.enqueue(entry("a")).ok, true);
  assert.deepEqual(queue.enqueue(entry("a")), { ok: false, error: "ALREADY_QUEUED" });
  assert.equal(queue.cancel("a"), true);
  assert.equal(queue.isQueued("a"), false);
});

test("solo queue creates a match when its target is reached", () => {
  const queue = new MatchmakingQueue();
  queue.enqueue(entry("a"));
  queue.enqueue(entry("b"));
  const match = queue.takeMatch("solo", "eu-west", 2000);
  assert.equal(match?.players.length, matchmakingTarget("solo"));
  assert.equal(queue.queueSize("solo", "eu-west"), 0);
});

test("matchmaking prefers the closest available skill rating", () => {
  const queue = new MatchmakingQueue();
  queue.enqueue(entry("a", "solo", "eu-west", 1000, 1000));
  queue.enqueue(entry("b", "solo", "eu-west", 2500, 1100));
  queue.enqueue(entry("c", "solo", "eu-west", 1100, 1200));
  const match = queue.takeMatch("solo", "eu-west", 2000);
  assert.deepEqual(match?.players.map(player => player.playerId), ["a", "c"]);
  assert.equal(queue.isQueued("b"), true);
});

test("duo and squad queues use larger player targets", () => {
  assert.equal(matchmakingTarget("duo"), 4);
  assert.equal(matchmakingTarget("squad"), 8);
});
