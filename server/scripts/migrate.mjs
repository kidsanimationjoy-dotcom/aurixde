import { readFile, readdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Pool } from "pg";

const here = dirname(fileURLToPath(import.meta.url));
const migrationDirectory = resolve(here, "../migrations");
const migrationPaths = (await readdir(migrationDirectory))
  .filter(name => /^\\d{4}_[a-z0-9_]+\\.sql$/.test(name))
  .sort()
  .map(name => resolve(migrationDirectory, name));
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
