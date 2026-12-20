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
  assert.ok(cards.some(card => card.id === "football-mode-card" && card.requiredRank === "Heroic"));
  assert.ok(cards.some(card => card.id === "racing-mode-card" && card.requiredRank === "Heroic"));
  assert.ok(cards.every(card => !/evolv(e|ing).*aurix|aurix.*evolv(e|ing)/i.test(card.name + " " + card.description + " " + card.benefit)));
});
