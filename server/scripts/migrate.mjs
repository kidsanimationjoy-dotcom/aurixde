import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Pool } from "pg";

const here = dirname(fileURLToPath(import.meta.url));
const migrationPaths = [
  resolve(here, "../migrations/0001_global_identity_social.sql"),
  resolve(here, "../migrations/0002_durable_match_results.sql"),
  resolve(here, "../migrations/0003_friend_request_pair_guard.sql"),
  resolve(here, "../migrations/0004_regional_room_invites.sql"),
  resolve(here, "../migrations/0005_invite_instance_binding.sql"),
  resolve(here, "../migrations/0006_player_name_cards.sql"),
  resolve(here, "../migrations/0007_tournament_card_inventory.sql"),
  resolve(here, "../migrations/0008_persistent_aurix_evolution.sql"),
  resolve(here, "../migrations/0009_aurix_room_memory.sql"),
  resolve(here, "../migrations/0010_aurix_draft_versions.sql"),
  resolve(here, "../migrations/0011_tournament_state.sql"),
  resolve(here, "../migrations/0012_daily_missions.sql"),
  resolve(here, "../migrations/0013_aurix_github_pull_request_links.sql")
];
const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error("DATABASE_URL is required to apply HACKATHON migrations.");
  process.exitCode = 1;
} else {
  const pool = new Pool({
    connectionString,
    max: 1,
    connectionTimeoutMillis: 5000,
    ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: true } : undefined
  });
  const client = await pool.connect();
  try {
    for (const migrationPath of migrationPaths) {
      const sql = await readFile(migrationPath, "utf8");
      await client.query("BEGIN");
      await client.query(sql);
      await client.query("COMMIT");
      console.log("Applied " + migrationPath.split("/").pop());
    }
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    console.error("Migration failed:", error instanceof Error ? error.message : "unknown error");
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}
