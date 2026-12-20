import { test } from "node:test";
import assert from "node:assert/strict";
import { selectGlobalMatchGroup, type GlobalQueueEntry } from "./redisMatchmaking.js";

const entry = (playerId: string, instance: string, skill: number, time: number, region = "africa-west"): GlobalQueueEntry => ({
  playerId,
  displayName: playerId,
  gameMode: "solo",
  region,
  skillRating: skill,
  enqueuedAt: time,
  serverUrl: "https://" + instance + ".example",
  serverInstanceId: instance
});

test("global group selection prefers similar skill while preserving oldest queue anchor", () => {
  const selected = selectGlobalMatchGroup([
    entry("oldest", "a", 1000, 1000),
    entry("far", "b", 2600, 1100),
    entry("near", "b", 1050, 1200)
  ], 2);
  assert.deepEqual(selected?.players.map(player => player.playerId), ["oldest", "near"]);
});

test("global group selects the majority server instance as host", () => {
  const selected = selectGlobalMatchGroup([
    entry("a", "instance-a", 1000, 1000),
    entry("b", "instance-b", 1010, 1100),
    entry("c", "instance-b", 1020, 1200),
    entry("d", "instance-c", 1030, 1300)
  ], 4);
  assert.equal(selected?.host.serverInstanceId, "instance-b");
  assert.equal(selected?.host.playerId, "b");
});

test("global group refuses an incomplete player set", () => {
  assert.equal(selectGlobalMatchGroup([entry("a", "a", 1, 1)], 2), null);
});
