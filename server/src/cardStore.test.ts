import test from "node:test";
import assert from "node:assert/strict";
import { listStoreCards } from "./cardStore.js";

test("Hackacoins card catalog has one live purchasable card and useful upcoming cards", () => {
  const cards = listStoreCards();
  assert.equal(cards.find(card => card.id === "name-card")?.status, "available");
  assert.equal(cards.find(card => card.id === "name-card")?.price, 5000);
  assert.ok(cards.some(card => card.id === "aurix-memory-card" && card.status === "coming_soon"));
  assert.ok(cards.some(card => card.id === "creator-blueprint-card" && card.status === "coming_soon"));
  assert.ok(cards.some(card => card.id === "world-slot-card" && card.status === "coming_soon"));
  assert.ok(cards.every(card => card.status === "available" || card.status === "coming_soon"));
});
