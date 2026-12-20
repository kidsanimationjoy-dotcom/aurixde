import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_ARENA, DEFAULT_FIGHTER, validateArena, validateFighter } from "./gameTypes.js";

test("fighter validation accepts only approved styles and abilities", () => {
  const fighter = validateFighter({
    name: "Nova", style: "agile", ability: "dash", color: "#AABBCC",
    description: "A fast arena fighter"
  });
  assert.equal(fighter.name, "Nova");
  assert.equal(fighter.style, "agile");
  assert.equal(fighter.ability, "dash");
  assert.equal(fighter.color, "#AABBCC");
});

test("fighter validation falls back from unapproved code-like values", () => {
  const fighter = validateFighter({
    name: "<script>alert(1)</script>", style: "god-mode",
    ability: "execute-code", color: "red", description: "x".repeat(400)
  });
  assert.equal(fighter.style, DEFAULT_FIGHTER.style);
  assert.equal(fighter.ability, DEFAULT_FIGHTER.ability);
  assert.equal(fighter.color, DEFAULT_FIGHTER.color);
  assert.ok(fighter.name.length <= 24);
  assert.ok(!fighter.name.includes("<"));
  assert.ok(fighter.description.length <= 180);
});

test("arena validation limits themes, colors and text", () => {
  const arena = validateArena({
    name: "Orbit", theme: "space", palette: ["#000000", "invalid", "#FFFFFF"],
    description: "A zero-gravity arena"
  });
  assert.equal(arena.theme, "space");
  assert.deepEqual(arena.palette, ["#000000", "#FFFFFF"]);
  const fallback = validateArena({ theme: "script", palette: ["url(javascript:alert(1))"] });
  assert.equal(fallback.theme, DEFAULT_ARENA.theme);
  assert.deepEqual(fallback.palette, DEFAULT_ARENA.palette);
});
