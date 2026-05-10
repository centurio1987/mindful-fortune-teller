import type { UserMemory } from "@wrtn/shared";
// apps/server/repositories/memory-repo.ts — UserMemory SQL queries
import { getDb } from "../db/database";

interface MemoryRow {
  id: string;
  userId: string;
  memoryType: string;
  category: string;
  content: string;
  sourceType: string;
  sourceId: string | null;
  userConfirmed: number;
  recordedAt: string;
  expiresAt: string | null;
}

function rowToMemory(row: MemoryRow): UserMemory {
  return {
    id: row.id,
    userId: row.userId,
    memoryType: row.memoryType as UserMemory["memoryType"],
    category: row.category as UserMemory["category"],
    content: row.content,
    sourceType: row.sourceType as UserMemory["sourceType"],
    sourceId: row.sourceId,
    userConfirmed: row.userConfirmed === 1,
    recordedAt: row.recordedAt,
    expiresAt: row.expiresAt,
  };
}

/** Lists all non-expired memories for a user, ordered by recordedAt DESC. */
export function listByUser(userId: string): UserMemory[] {
  return getDb()
    .query<MemoryRow, [string]>(
      "SELECT * FROM UserMemory WHERE userId = ? AND (expiresAt IS NULL OR expiresAt > datetime('now')) ORDER BY recordedAt DESC"
    )
    .all(userId)
    .map(rowToMemory);
}

/** Finds a memory by ID. Returns null if not found. */
export function findById(id: string): UserMemory | null {
  const row = getDb().query<MemoryRow, [string]>("SELECT * FROM UserMemory WHERE id = ?").get(id);
  return row ? rowToMemory(row) : null;
}

export interface CreateMemoryInput {
  id: string;
  userId: string;
  memoryType: UserMemory["memoryType"];
  category: UserMemory["category"];
  content: string;
  sourceType: UserMemory["sourceType"];
  sourceId?: string | null;
  userConfirmed?: boolean;
  expiresAt?: string | null;
}

/** Creates a new memory record. */
export function create(input: CreateMemoryInput): UserMemory {
  const db = getDb();
  db.run(
    `INSERT INTO UserMemory (id, userId, memoryType, category, content, sourceType, sourceId, userConfirmed, expiresAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.id,
      input.userId,
      input.memoryType,
      input.category,
      input.content,
      input.sourceType,
      input.sourceId ?? null,
      input.userConfirmed ? 1 : 0,
      input.expiresAt ?? null,
    ]
  );
  const row = db.query<MemoryRow, [string]>("SELECT * FROM UserMemory WHERE id = ?").get(input.id);
  if (!row) throw new Error(`Failed to create memory: ${input.id}`);
  return rowToMemory(row);
}

/** Deletes a memory record by ID. */
export function deleteById(id: string): void {
  getDb().run("DELETE FROM UserMemory WHERE id = ?", [id]);
}

/** Deletes every memory record owned by the user. Returns the number of rows deleted. */
export function deleteAllByUser(userId: string): number {
  const result = getDb().run("DELETE FROM UserMemory WHERE userId = ?", [userId]);
  return result.changes;
}

/** Updates userConfirmed flag (user explicitly confirms a memory). */
export function confirmMemory(id: string): void {
  getDb().run("UPDATE UserMemory SET userConfirmed = 1 WHERE id = ?", [id]);
}
