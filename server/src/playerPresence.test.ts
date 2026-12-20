import { test } from "node:test";
import assert from "node:assert/strict";
import { PlayerPresence } from "./playerPresence.js";

test("presence aggregates multiple sockets and goes offline after the last disconnect", async () => {
  const presence = new PlayerPresence(undefined, 60, 45_000);
  assert.equal((await presence.connect("p1", "s1", 1000)).becameOnline, true);
  assert.equal((await presence.connect("p1", "s2", 1100)).count, 2);
  assert.equal((await presence.disconnect("p1", "s1", 1200)).becameOffline, false);
  assert.equal(await presence.isOnline("p1", 1300), true);
  assert.equal((await presence.disconnect("p1", "s2", 1400)).becameOffline, true);
  assert.equal(await presence.isOnline("p1", 1500), false);
});

test("presence expires stale local sockets", async () => {
  const presence = new PlayerPresence(undefined, 60, 1000);
  await presence.connect("p1", "s1", 1000);
  assert.equal(await presence.isOnline("p1", 2501), false);
});

test("heartbeat keeps a connected socket online", async () => {
  const presence = new PlayerPresence(undefined, 60, 1000);
  await presence.connect("p1", "s1", 1000);
  await presence.heartbeat("p1", "s1", 1800);
  assert.equal(await presence.isOnline("p1", 2500), true);
});
