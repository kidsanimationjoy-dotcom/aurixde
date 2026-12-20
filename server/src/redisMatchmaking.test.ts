import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createClient } from "redis";
import { RedisMatchmakingCoordinator } from "./redisMatchmaking.js";
import { PlayerPresence } from "./playerPresence.js";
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

test("global group minimizes worst-case measured latency before average latency", () => {
  const regions = [
    { region: "africa-west", url: "https://africa.example", instanceId: "africa-host" },
    { region: "europe-west", url: "https://europe.example", instanceId: "europe-host" }
  ];
  const players = [
    { ...entry("p1", "current-a", 1000, 1000), latencyByRegion: { "africa-west": 10, "europe-west": 120 } },
    { ...entry("p2", "current-b", 1020, 1100), latencyByRegion: { "africa-west": 200, "europe-west": 130 } }
  ];
  const selected = selectGlobalMatchGroup(players, 2, regions);
  assert.equal(selected?.regionEndpoint?.region, "europe-west");
  assert.equal(selected?.regionEndpoint?.instanceId, "europe-host");
});

test("global group refuses an incomplete player set", () => {
  assert.equal(selectGlobalMatchGroup([entry("a", "a", 1, 1)], 2), null);
});

test("Redis presence aggregates sockets across server instances", {
  skip: process.env.HACKATHON_REDIS_TESTS !== "true" || !process.env.REDIS_URL
}, async () => {
  const client = createClient({ url: process.env.REDIS_URL });
  client.on("error", () => undefined);
  await client.connect();
  try {
    const presence = new PlayerPresence(client);
    const playerId = randomUUID();
    const firstConnection = "instance-a-" + randomUUID();
    const secondConnection = "instance-b-" + randomUUID();
    await presence.connect(playerId, firstConnection);
    await presence.connect(playerId, secondConnection);
    assert.equal(await presence.isOnline(playerId), true);
    const firstDisconnect = await presence.disconnect(playerId, firstConnection);
    assert.equal(firstDisconnect.count, 1);
    assert.equal(firstDisconnect.becameOffline, false);
    const secondDisconnect = await presence.disconnect(playerId, secondConnection);
    assert.equal(secondDisconnect.count, 0);
    assert.equal(secondDisconnect.becameOffline, true);
  } finally {
    await client.quit();
  }
});

test("Redis global queue assigns, claims and completes a cross-region match ticket", {
  skip: process.env.HACKATHON_REDIS_TESTS !== "true" || !process.env.REDIS_URL
}, async () => {
  const client = createClient({ url: process.env.REDIS_URL });
  client.on("error", () => undefined);
  await client.connect();
  try {
    const coordinator = new RedisMatchmakingCoordinator(client);
    const suffix = randomUUID();
    const firstId = randomUUID();
    const secondId = randomUUID();
    const first = await coordinator.enqueue({
      playerId: firstId, displayName: "First", gameMode: "solo", region: "africa-west",
      skillRating: 1000, enqueuedAt: Date.now(), serverUrl: "https://africa-instance.example",
      serverInstanceId: "africa-instance-" + suffix
    });
    const second = await coordinator.enqueue({
      playerId: secondId, displayName: "Second", gameMode: "solo", region: "europe-west",
      skillRating: 1050, enqueuedAt: Date.now() + 1, serverUrl: "https://europe-instance.example",
      serverInstanceId: "europe-instance-" + suffix
    });
    assert.equal(first.ok, true);
    assert.equal(second.ok, true);
    const ticket = await coordinator.tryFormTicket("solo");
    assert.ok(ticket);
    assert.equal(ticket.players.length, 2);
    assert.equal((await coordinator.getPlayerTicket(firstId))?.id, ticket.id);
    assert.equal((await coordinator.getPlayerTicket(secondId))?.id, ticket.id);
    const waiting = await coordinator.claim(ticket.id, firstId, ticket.hostInstanceId);
    assert.equal(waiting.status, "waiting");
    const ready = await coordinator.claim(ticket.id, secondId, ticket.hostInstanceId);
    assert.equal(ready.status, "ready");
    if (ready.status !== "ready") throw new Error("Expected a ready match ticket");
    await coordinator.complete(ticket, ready.lockToken!, "ROOM42");
    const completed = await coordinator.getPlayerTicket(firstId);
    assert.equal(completed?.status, "completed");
    assert.equal(completed?.roomCode, "ROOM42");
    const cancelA = randomUUID();
    const cancelB = randomUUID();
    await coordinator.enqueue({
      playerId: cancelA, displayName: "Cancel A", gameMode: "solo", region: "africa-west",
      skillRating: 1000, enqueuedAt: Date.now() + 10, serverUrl: "https://africa-instance.example",
      serverInstanceId: "africa-instance-" + suffix
    });
    await coordinator.enqueue({
      playerId: cancelB, displayName: "Cancel B", gameMode: "solo", region: "europe-west",
      skillRating: 1000, enqueuedAt: Date.now() + 11, serverUrl: "https://europe-instance.example",
      serverInstanceId: "europe-instance-" + suffix
    });
    const cancelTicket = await coordinator.tryFormTicket("solo");
    assert.ok(cancelTicket);
    const cancelled = await coordinator.cancel(cancelA);
    assert.equal(cancelled.removed, true);
    assert.equal(cancelled.ticket?.status, "cancelled");
    const rejectedClaim = await coordinator.claim(cancelTicket.id, cancelB, cancelTicket.hostInstanceId);
    assert.equal(rejectedClaim.status, "invalid");
    if (rejectedClaim.status === "invalid") assert.equal(rejectedClaim.error, "MATCH_TICKET_CANCELLED");
  } finally {
    await client.quit();
  }
});
