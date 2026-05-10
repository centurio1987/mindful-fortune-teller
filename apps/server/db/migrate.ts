// apps/server/db/migrate.ts — migration entry point
// Reads all migrations/NNNN-*.sql files in order and applies them sequentially.

import { Database } from "bun:sqlite";
import { readdirSync } from "node:fs";
import { join } from "node:path";

const DB_PATH = process.env.DB_PATH ?? "./data/mindful.db";

export async function migrateDb(): Promise<void> {
  // Ensure data directory exists
  const dataDir = DB_PATH.split("/").slice(0, -1).join("/");
  await Bun.$`mkdir -p ${dataDir}`.quiet();

  const db = new Database(DB_PATH);

  // Enable WAL mode for better concurrency
  db.run("PRAGMA journal_mode = WAL;");
  db.run("PRAGMA foreign_keys = ON;");

  // Create migrations tracking table
  db.run(`
    CREATE TABLE IF NOT EXISTS _migrations (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      filename    TEXT NOT NULL UNIQUE,
      appliedAt   TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  const migrationsDir = join(import.meta.dir, "migrations");
  const files = readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  for (const filename of files) {
    const already = db.query("SELECT id FROM _migrations WHERE filename = ?").get(filename);
    if (already) {
      continue;
    }

    const sql = await Bun.file(join(migrationsDir, filename)).text();
    db.run(sql);
    db.run("INSERT INTO _migrations (filename) VALUES (?)", [filename]);
  }

  db.close();
}

// Allow running directly: bun apps/server/db/migrate.ts
if (import.meta.main) {
  migrateDb().catch((err) => {
    console.error("[migrate] error", err);
    process.exit(1);
  });
}
