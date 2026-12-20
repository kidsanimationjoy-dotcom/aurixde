import test from "node:test";
import assert from "node:assert/strict";
import { listStoreCards } from "./cardStore.js";

test("Hackacoins store contains exactly six tournament and identity cards", () => {
  const cards = listStoreCards();
  assert.equal(cards.length, 6);
  assert.equal(new Set(cards.map(card => card.id)).size, 6);
  assert.equal(new Set(cards.map(card => card.name)).size, 6);
  assert.deepEqual(
    [...new Set(cards.map(card => card.category))].sort(),
    ["identity", "tournaments"]
  );
});

test("implemented Name and tournament cards are purchasable while identity extras stay locked", () => {
  const cards = listStoreCards();
  const nameCard = cards.find(card => card.id === "name-card");
  assert.equal(nameCard?.status, "available");
  assert.equal(nameCard?.price, 500);
  assert.match(nameCard?.benefit ?? "", /free Name Card/i);
  assert.equal(cards.filter(card => card.status === "available").length, 4);
  assert.deepEqual(
    cards.filter(card => card.status === "coming_soon").map(card => card.id).sort(),
    ["name-style-card", "profile-title-card"].sort()
  );
});

test("tournament cards do not bypass qualification requirements", () => {
  const tournamentCards = listStoreCards().filter(card => card.category === "tournaments");
  assert.equal(tournamentCards.length, 3);
  assert.ok(tournamentCards.every(card => card.status === "available"));
  assert.ok(tournamentCards.every(card => card.purchaseRoute === "/store/cards/purchase"));
  assert.ok(tournamentCards.every(card => /eligib|requirements|qualification|rank rules/i.test(card.description + " " + card.benefit)));
});
