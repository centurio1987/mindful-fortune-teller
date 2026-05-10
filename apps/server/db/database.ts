// apps/server/db/database.ts — shared SQLite DB singleton
import { Database } from "bun:sqlite";

let _db: Database | null = null;

/**
 * Returns the shared SQLite database connection.
 * Initializes once with WAL mode and foreign key enforcement.
 */
export function getDb(): Database {
  if (!_db) {
    const path = process.env.DB_PATH ?? "./data/mindful.db";
    _db = new Database(path);
    _db.run("PRAGMA journal_mode = WAL;");
    _db.run("PRAGMA foreign_keys = ON;");
  }
  return _db;
}

/** For testing — replace the DB instance with a test DB */
export function setDb(db: Database): void {
  _db = db;
}

/** For testing — close and clear the DB instance */
export function closeDb(): void {
  _db?.close();
  _db = null;
}
