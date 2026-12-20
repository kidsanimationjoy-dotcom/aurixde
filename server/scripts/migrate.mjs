import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Pool } from "pg";

const here = dirname(fileURLToPath(import.meta.url));
const migrationPaths = [\n  resolve(here, "../migrations/0001_global_identity_social.sql"),\n  resolve(here, "../migrations/0002_durable_match_results.sql")\n];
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
    const sql = await readFile(migrationPath, "utf8");
    await client.query("BEGIN");
    await client.query(sql);
    await client.query("COMMIT");
    console.log("Applied 0001_global_identity_social.sql");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    console.error("Migration failed:", error instanceof Error ? error.message : "unknown error");
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}
