import { Database } from "bun:sqlite";
import { afterEach, beforeEach, expect, test } from "bun:test";
import { existsSync, unlinkSync } from "node:fs";
import { join } from "node:path";

const MIGRATIONS_DIR = join(import.meta.dir, "migrations");
const TEST_DB_PATH = join(import.meta.dir, "__test_migrate__.db");

const EXPECTED_TABLES = [
  "User",
  "UserRefreshToken",
  "AIPartner",
  "UserPartnerRelation",
  "UserMemory",
  "Journal",
  "JournalEmotionTag",
  "JournalTreeNode",
  "JournalTreeEdge",
  "Mirror",
  "MirrorTag",
  "Conversation",
  "Message",
  "FortuneCard",
  "DailyFortune",
  "ScrollOfDestiny",
  "ScrollChapter",
  "ScrollPage",
  "FortuneNotification",
];

function runMigrations(dbPath: string): Database {
  const db = new Database(dbPath);
  db.run("PRAGMA journal_mode = WAL;");
  db.run("PRAGMA foreign_keys = ON;");

  db.run(`
    CREATE TABLE IF NOT EXISTS _migrations (
      id        INTEGER PRIMARY KEY AUTOINCREMENT,
      filename  TEXT NOT NULL UNIQUE,
      appliedAt TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  const { readdirSync } = require("node:fs") as typeof import("node:fs");
  const files = readdirSync(MIGRATIONS_DIR)
    .filter((f: string) => f.endsWith(".sql"))
    .sort();

  for (const filename of files) {
    const already = db.query("SELECT id FROM _migrations WHERE filename = ?").get(filename);
    if (already) continue;
    const sql = require("node:fs").readFileSync(join(MIGRATIONS_DIR, filename), "utf-8") as string;
    db.run(sql);
    db.run("INSERT INTO _migrations (filename) VALUES (?)", [filename]);
  }

  return db;
}

beforeEach(() => {
  if (existsSync(TEST_DB_PATH)) unlinkSync(TEST_DB_PATH);
});

afterEach(() => {
  if (existsSync(TEST_DB_PATH)) unlinkSync(TEST_DB_PATH);
});

test("migration creates all expected tables", () => {
  const db = runMigrations(TEST_DB_PATH);

  const tables = db
    .query(
      "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_migrations'"
    )
    .all() as { name: string }[];

  const tableNames = tables.map((t) => t.name);

  for (const expected of EXPECTED_TABLES) {
    expect(tableNames).toContain(expected);
  }

  db.close();
});

test("migration is idempotent — running twice does not fail", () => {
  // First run
  const db1 = runMigrations(TEST_DB_PATH);
  db1.close();

  // Second run on same DB
  expect(() => {
    const db2 = runMigrations(TEST_DB_PATH);
    db2.close();
  }).not.toThrow();
});

test("_migrations table tracks applied files", () => {
  const db = runMigrations(TEST_DB_PATH);

  const applied = db.query("SELECT filename FROM _migrations ORDER BY filename").all() as {
    filename: string;
  }[];

  expect(applied.length).toBeGreaterThan(0);
  expect(applied[0]?.filename).toBe("0001-initial.sql");

  db.close();
});

test("User table has correct columns", () => {
  const db = runMigrations(TEST_DB_PATH);

  const cols = db.query("PRAGMA table_info(User)").all() as {
    name: string;
    type: string;
    notnull: number;
  }[];
  const colNames = cols.map((c) => c.name);

  expect(colNames).toContain("id");
  expect(colNames).toContain("email");
  expect(colNames).toContain("passwordHash");
  expect(colNames).toContain("onboardingStep");
  expect(colNames).toContain("speechTonePreference");
  expect(colNames).toContain("birthCalendarType");

  db.close();
});

test("foreign key constraints are enforced", () => {
  const db = runMigrations(TEST_DB_PATH);
  db.run("PRAGMA foreign_keys = ON;");

  // Inserting a UserRefreshToken for a non-existent user should fail
  expect(() => {
    db.run("INSERT INTO UserRefreshToken (id, userId, token, expiresAt) VALUES (?, ?, ?, ?)", [
      "rt-1",
      "nonexistent-user",
      "tok123",
      "2099-01-01",
    ]);
  }).toThrow();

  db.close();
});
