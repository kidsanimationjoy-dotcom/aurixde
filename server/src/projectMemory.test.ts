import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ProjectMemoryStore, type ProjectMemoryEntry } from "./projectMemory.js";

test("project memory survives restart and remains isolated by owner and project", async () => {
  const directory = await mkdtemp(join(tmpdir(), "aurix-memory-"));
  const file = join(directory, "memory.json");
  try {
    const first = new ProjectMemoryStore(file);
    const saved = await first.add("account-1", "project-a", "decision", "Use a calm cinematic art direction.");
    await first.add("account-1", "project-b", "todo", "Create the settings screen.");
    await first.add("account-2", "project-a", "reference", "Separate account note.");

    const restarted = new ProjectMemoryStore(file);
    const projectA = await restarted.list("account-1", "project-a");
    assert.equal(projectA.length, 1);
    assert.equal(projectA[0].id, saved.id);
    assert.equal(projectA[0].content, "Use a calm cinematic art direction.");
    assert.equal((await restarted.list("account-2", "project-a")).length, 1);
    assert.equal((await restarted.list("account-1", "project-b")).length, 1);
    assert.equal((await restarted.list("account-3", "project-a")).length, 0);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("project memory validates input and supports owner-scoped deletion", async () => {
  const directory = await mkdtemp(join(tmpdir(), "aurix-memory-"));
  const file = join(directory, "memory.json");
  try {
    const store = new ProjectMemoryStore(file);
    await assert.rejects(() => store.add("bad owner!", "project-a", "decision", "A note"));
    await assert.rejects(() => store.add("account-1", "project-a", "decision", "   "));
    await assert.rejects(() => store.add("account-1", "project-a", "decision", "x".repeat(2001)));

    const entry = await store.add("account-1", "project-a", "progress", "The environment blockout is approved.");
    assert.equal(await store.delete("account-2", "project-a", entry.id), false);
    assert.equal(await store.delete("account-1", "project-a", entry.id), true);
    assert.equal((await store.list("account-1", "project-a")).length, 0);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("project memory evicts the oldest entry at the per-project limit", async () => {
  const directory = await mkdtemp(join(tmpdir(), "aurix-memory-"));
  const file = join(directory, "memory.json");
  try {
    const store = new ProjectMemoryStore(file);
    const entries: ProjectMemoryEntry[] = [];
    for (let index = 0; index < 101; index++) {
      entries.push(await store.add("account-1", "project-a", "todo", "Task " + index));
    }
    const saved = await store.list("account-1", "project-a");
    assert.equal(saved.length, 100);
    assert.equal(saved.some(item => item.id === entries[0].id), false);
    assert.equal(saved.at(-1)?.id, entries[100].id);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
