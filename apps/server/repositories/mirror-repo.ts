import type { Mirror, MirrorTag } from "@wrtn/shared";
// apps/server/repositories/mirror-repo.ts — Mirror + MirrorTag SQL queries
import { getDb } from "../db/database";

interface MirrorRow {
  id: string;
  userId: string;
  nickname: string | null;
  selfIntroduction: string | null;
  clarityScore: number;
  createdAt: string;
  updatedAt: string;
}

interface MirrorTagRow {
  id: string;
  mirrorId: string;
  area: string;
  content: string;
  sourceType: string;
  isActive: number;
  userConfirmed: number;
  clarityDecayAt: string | null;
  createdAt: string;
  updatedAt: string;
}

function rowToMirror(row: MirrorRow): Mirror {
  return {
    id: row.id,
    userId: row.userId,
    nickname: row.nickname,
    selfIntroduction: row.selfIntroduction,
    clarityScore: row.clarityScore,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function rowToTag(row: MirrorTagRow): MirrorTag {
  return {
    id: row.id,
    mirrorId: row.mirrorId,
    area: row.area as MirrorTag["area"],
    content: row.content,
    sourceType: row.sourceType as MirrorTag["sourceType"],
    isActive: row.isActive === 1,
    userConfirmed: row.userConfirmed === 1,
    clarityDecayAt: row.clarityDecayAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function getTagsForMirror(mirrorId: string): MirrorTag[] {
  return getDb()
    .query<MirrorTagRow, [string]>(
      "SELECT * FROM MirrorTag WHERE mirrorId = ? AND isActive = 1 ORDER BY createdAt ASC"
    )
    .all(mirrorId)
    .map(rowToTag);
}

/** Finds the mirror record for a user. Creates one if it doesn't exist. */
export function findOrCreateByUser(userId: string): Mirror & { tags: MirrorTag[] } {
  const db = getDb();
  let row = db.query<MirrorRow, [string]>("SELECT * FROM Mirror WHERE userId = ?").get(userId);

  if (!row) {
    const id = crypto.randomUUID();
    db.run("INSERT INTO Mirror (id, userId) VALUES (?, ?)", [id, userId]);
    row = db.query<MirrorRow, [string]>("SELECT * FROM Mirror WHERE id = ?").get(id);
    if (!row) throw new Error("Failed to create mirror");
  }

  return { ...rowToMirror(row), tags: getTagsForMirror(row.id) };
}

/** Finds the mirror record for a user (without creating). Returns null if not found. */
export function findByUserId(userId: string): (Mirror & { tags: MirrorTag[] }) | null {
  const db = getDb();
  const row = db.query<MirrorRow, [string]>("SELECT * FROM Mirror WHERE userId = ?").get(userId);
  if (!row) return null;
  return { ...rowToMirror(row), tags: getTagsForMirror(row.id) };
}

/** Updates mirror base fields (nickname, selfIntroduction). */
export function updateMirrorBase(
  mirrorId: string,
  input: { nickname?: string | null; selfIntroduction?: string | null }
): void {
  const db = getDb();
  const sets: string[] = ["updatedAt = datetime('now')"];
  const values: unknown[] = [];

  if (input.nickname !== undefined) {
    sets.push("nickname = ?");
    values.push(input.nickname);
  }
  if (input.selfIntroduction !== undefined) {
    sets.push("selfIntroduction = ?");
    values.push(input.selfIntroduction);
  }

  values.push(mirrorId);
  db.run(
    `UPDATE Mirror SET ${sets.join(", ")} WHERE id = ?`,
    values as Parameters<typeof db.run>[1]
  );
}

/** Updates clarityScore for a mirror. */
export function updateClarityScore(mirrorId: string, score: number): void {
  getDb().run("UPDATE Mirror SET clarityScore = ?, updatedAt = datetime('now') WHERE id = ?", [
    score,
    mirrorId,
  ]);
}

/** Creates a new mirror tag. */
export function createTag(
  mirrorId: string,
  area: MirrorTag["area"],
  content: string,
  sourceType: MirrorTag["sourceType"],
  options?: { userConfirmed?: boolean; clarityDecayAt?: string | null }
): MirrorTag {
  const db = getDb();
  const id = crypto.randomUUID();
  db.run(
    `INSERT INTO MirrorTag (id, mirrorId, area, content, sourceType, userConfirmed, clarityDecayAt)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      mirrorId,
      area,
      content,
      sourceType,
      options?.userConfirmed ? 1 : 0,
      options?.clarityDecayAt ?? null,
    ]
  );
  const row = db.query<MirrorTagRow, [string]>("SELECT * FROM MirrorTag WHERE id = ?").get(id);
  if (!row) throw new Error(`Failed to create mirror tag: ${id}`);
  return rowToTag(row);
}

/** Deactivates a tag (soft-delete). */
export function deactivateTag(tagId: string): void {
  getDb().run("UPDATE MirrorTag SET isActive = 0, updatedAt = datetime('now') WHERE id = ?", [
    tagId,
  ]);
}

/** Confirms a tag (user explicitly confirms an AI suggestion). */
export function confirmTag(tagId: string): void {
  getDb().run("UPDATE MirrorTag SET userConfirmed = 1, updatedAt = datetime('now') WHERE id = ?", [
    tagId,
  ]);
}

/** Finds a tag by ID. */
export function findTagById(id: string): MirrorTag | null {
  const row = getDb().query<MirrorTagRow, [string]>("SELECT * FROM MirrorTag WHERE id = ?").get(id);
  return row ? rowToTag(row) : null;
}
