import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizePassword, normalizeUsername, AuthError } from "./playerAuth.js";

test("username accepts public handles and rejects malformed values", () => {
  assert.equal(normalizeUsername("Player_2026"), "Player_2026");
  for (const value of ["ab", "has space", "bad-name", "", "x".repeat(25)]) {
    assert.throws(() => normalizeUsername(value), AuthError);
  }
});

test("password policy enforces a bounded minimum length", () => {
  assert.equal(normalizePassword("a-secure-password"), "a-secure-password");
  assert.throws(() => normalizePassword("short"), AuthError);
  assert.throws(() => normalizePassword("x".repeat(129)), AuthError);
});
