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

test("only the implemented Name Card is purchasable", () => {
  const cards = listStoreCards();
  const nameCard = cards.find(card => card.id === "name-card");
  assert.equal(nameCard?.status, "available");
  assert.equal(nameCard?.price, 5000);
  assert.match(nameCard?.benefit ?? "", /free Name Card/i);
  assert.equal(cards.filter(card => card.status === "available").length, 1);
  assert.deepEqual(
    cards.filter(card => card.status === "coming_soon").map(card => card.id).sort(),
    ["duo-cup-entry-card", "name-style-card", "open-cup-entry-card", "profile-title-card", "tournament-entry-card"].sort()
  );
});

test("tournament cards do not bypass qualification requirements", () => {
  const tournamentCards = listStoreCards().filter(card => card.category === "tournaments");
  assert.equal(tournamentCards.length, 3);
  assert.ok(tournamentCards.every(card => /eligib|requirements|qualification|rank rules/i.test(card.description + " " + card.benefit)));
});
