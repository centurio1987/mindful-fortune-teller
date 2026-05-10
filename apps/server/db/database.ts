import { Database } from "bun:sqlite";
// apps/server/db/database.ts — shared SQLite DB singleton
import { AsyncLocalStorage } from "node:async_hooks";

let _db: Database | null = null;
const dbContext = new AsyncLocalStorage<Database>();

/**
 * Returns the active SQLite database connection.
 * - Inside a withDb() scope, returns the scoped DB (used by integration tests for isolation).
 * - Otherwise falls back to the process-wide singleton.
 *
 * AsyncLocalStorage prevents singleton races when Bun runs multiple test files in parallel:
 * each request dispatched via test-server runs inside its own withDb() scope, so getDb()
 * returns that test's DB even if another file has overwritten the singleton.
 */
export function getDb(): Database {
  const scoped = dbContext.getStore();
  if (scoped) return scoped;

  if (!_db) {
    const path = process.env.DB_PATH ?? "./data/mindful.db";
    _db = new Database(path);
    _db.run("PRAGMA journal_mode = WAL;");
    _db.run("PRAGMA foreign_keys = ON;");
  }
  return _db;
}

/**
 * Runs `fn` inside an AsyncLocalStorage scope where getDb() returns `db`.
 * Use in test request dispatchers to isolate per-request DB without touching the singleton.
 */
export function withDb<T>(db: Database, fn: () => Promise<T>): Promise<T>;
export function withDb<T>(db: Database, fn: () => T): T;
export function withDb<T>(db: Database, fn: () => T | Promise<T>): T | Promise<T> {
  return dbContext.run(db, fn);
}

/** For testing — replace the DB singleton with a test DB. Prefer withDb() for isolation. */
export function setDb(db: Database): void {
  _db = db;
}

/** For testing — close and clear the DB singleton */
export function closeDb(): void {
  _db?.close();
  _db = null;
}
