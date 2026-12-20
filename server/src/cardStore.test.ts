import test from "node:test";
import assert from "node:assert/strict";
import { listStoreCards } from "./cardStore.js";

test("Hackacoins store contains at least 100 distinct cards", () => {
  const cards = listStoreCards();
  assert.ok(cards.length >= 100, `expected at least 100 cards, received ${cards.length}`);
  assert.equal(new Set(cards.map(card => card.id)).size, cards.length);
  assert.equal(new Set(cards.map(card => card.name)).size, cards.length);
});

test("cards never evolve AURIX and only the implemented Name Card is purchasable", () => {
  const cards = listStoreCards();
  assert.equal(cards.find(card => card.id === "name-card")?.status, "available");
  assert.equal(cards.find(card => card.id === "name-card")?.price, 5000);
  assert.equal(cards.filter(card => card.status === "available").length, 1);
  assert.ok(cards.some(card => card.id === "tournament-entry-card"));
  assert.ok(cards.some(card => card.id === "game-room-vibe-card" && card.category === "room_creation"));
  assert.ok(cards.some(card => card.id === "advanced-room-vibe-card" && card.category === "room_creation"));
  assert.ok(cards.every(card => !/^(football|racing|basketball|volleyball|tennis|obstacle-course|parkour|karting|party-games|custom-game)-mode-card$/.test(card.id)));
  const roomCard = cards.find(card => card.id === "game-room-vibe-card");
  assert.match(roomCard?.benefit ?? "", /one custom HACKATHON room session/i);
  assert.match(roomCard?.benefit ?? "", /not create a separate game/i);
  assert.ok(cards.every(card => !/evolv(e|ing).*aurix|aurix.*evolv(e|ing)/i.test(card.name + " " + card.description + " " + card.benefit)));
});
