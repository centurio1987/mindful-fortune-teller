import type { UserRefreshToken } from "@wrtn/shared";
// apps/server/repositories/refresh-token-repo.ts — UserRefreshToken SQL queries
import { getDb } from "../db/database";

interface RefreshTokenRow {
  id: string;
  userId: string;
  token: string;
  expiresAt: string;
  createdAt: string;
}

function rowToToken(row: RefreshTokenRow): UserRefreshToken {
  return {
    id: row.id,
    userId: row.userId,
    token: row.token,
    expiresAt: row.expiresAt,
    createdAt: row.createdAt,
  };
}

export interface CreateRefreshTokenInput {
  id: string;
  userId: string;
  token: string;
  expiresAt: string; // ISO8601
}

/** Creates a new refresh token row. */
export function create(input: CreateRefreshTokenInput): UserRefreshToken {
  const db = getDb();
  db.run("INSERT INTO UserRefreshToken (id, userId, token, expiresAt) VALUES (?, ?, ?, ?)", [
    input.id,
    input.userId,
    input.token,
    input.expiresAt,
  ]);
  const row = db
    .query<RefreshTokenRow, [string]>("SELECT * FROM UserRefreshToken WHERE id = ?")
    .get(input.id);
  if (!row) throw new Error(`Failed to create refresh token: ${input.id}`);
  return rowToToken(row);
}

/** Finds a refresh token by its opaque token string. Returns null if not found. */
export function findByToken(token: string): UserRefreshToken | null {
  const row = getDb()
    .query<RefreshTokenRow, [string]>("SELECT * FROM UserRefreshToken WHERE token = ?")
    .get(token);
  return row ? rowToToken(row) : null;
}

/** Deletes a refresh token by its opaque token string (logout / invalidation). */
export function deleteByToken(token: string): void {
  getDb().run("DELETE FROM UserRefreshToken WHERE token = ?", [token]);
}

/** Deletes all refresh tokens for a user (force logout all sessions). */
export function deleteAllByUserId(userId: string): void {
  getDb().run("DELETE FROM UserRefreshToken WHERE userId = ?", [userId]);
}
