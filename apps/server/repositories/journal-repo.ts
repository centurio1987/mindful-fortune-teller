import type { Journal, JournalEmotionTag, JournalTreeEdge, JournalTreeNode } from "@wrtn/shared";
// apps/server/repositories/journal-repo.ts — Journal + emotion tags + tree SQL queries
import { getDb } from "../db/database";

// ── Row types ──────────────────────────────────────────────

interface JournalRow {
  id: string;
  userId: string;
  toolType: string;
  content: string;
  voiceUrl: string | null;
  photoUrl: string | null;
  dynamicPromptUsed: string | null;
  aiReferenceEnabled: number;
  createdAt: string;
  updatedAt: string;
}

interface EmotionTagRow {
  id: string;
  journalId: string;
  emotion: string;
  colorCode: string;
  emoji: string;
  customWord: string | null;
  taggedAt: string;
}

interface TreeNodeRow {
  id: string;
  userId: string;
  keyword: string;
  frequency: number;
  recencyWeight: number;
  lastSeenAt: string;
  updatedAt: string;
}

interface TreeEdgeRow {
  id: string;
  fromNodeId: string;
  toNodeId: string;
  coOccurrenceCount: number;
}

function rowToJournal(row: JournalRow, tags: JournalEmotionTag[]): Journal {
  return {
    id: row.id,
    userId: row.userId,
    toolType: row.toolType as Journal["toolType"],
    content: row.content,
    emotionTags: tags,
    dynamicPromptUsed: row.dynamicPromptUsed,
    aiReferenceEnabled: row.aiReferenceEnabled === 1,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function rowToTag(row: EmotionTagRow): JournalEmotionTag {
  return {
    id: row.id,
    journalId: row.journalId,
    emotion: row.emotion as JournalEmotionTag["emotion"],
    colorCode: row.colorCode,
    emoji: row.emoji,
    customWord: row.customWord,
    taggedAt: row.taggedAt,
  };
}

function getTagsForJournal(journalId: string): JournalEmotionTag[] {
  return getDb()
    .query<EmotionTagRow, [string]>(
      "SELECT * FROM JournalEmotionTag WHERE journalId = ? ORDER BY taggedAt ASC"
    )
    .all(journalId)
    .map(rowToTag);
}

/** Lists all journals for a user, ordered by createdAt DESC, id DESC. Supports compound cursor pagination.
 * Cursor format: "<createdAt>,<id>" — handles ties where multiple rows share the same timestamp.
 */
export function listByUser(userId: string, limit = 20, cursor?: string): Journal[] {
  const db = getDb();
  let rows: JournalRow[];

  if (cursor) {
    const [cursorTs, cursorId] = cursor.split(",");
    if (cursorTs && cursorId) {
      rows = db
        .query<JournalRow, [string, string, string, string, number]>(
          `SELECT * FROM Journal
           WHERE userId = ?
             AND (createdAt < ? OR (createdAt = ? AND id < ?))
           ORDER BY createdAt DESC, id DESC LIMIT ?`
        )
        .all(userId, cursorTs, cursorTs, cursorId, limit);
    } else {
      // Legacy: single timestamp cursor
      rows = db
        .query<JournalRow, [string, string, number]>(
          "SELECT * FROM Journal WHERE userId = ? AND createdAt < ? ORDER BY createdAt DESC LIMIT ?"
        )
        .all(userId, cursor, limit);
    }
  } else {
    rows = db
      .query<JournalRow, [string, number]>(
        "SELECT * FROM Journal WHERE userId = ? ORDER BY createdAt DESC, id DESC LIMIT ?"
      )
      .all(userId, limit);
  }

  return rows.map((row) => rowToJournal(row, getTagsForJournal(row.id)));
}

/** Finds a single journal by ID. Returns null if not found. */
export function findById(id: string): Journal | null {
  const row = getDb().query<JournalRow, [string]>("SELECT * FROM Journal WHERE id = ?").get(id);
  return row ? rowToJournal(row, getTagsForJournal(id)) : null;
}

export interface CreateJournalInput {
  id: string;
  userId: string;
  toolType: "journal" | "letter" | "self_compassion" | "value_clarification";
  content: string;
  emotionTags: Array<{
    emotion: string;
    colorCode: string;
    emoji: string;
    customWord?: string | null;
  }>;
  dynamicPromptUsed?: string | null;
  aiReferenceEnabled: boolean;
}

/** Creates a new journal entry with emotion tags. */
export function create(input: CreateJournalInput): Journal {
  const db = getDb();
  db.run(
    `INSERT INTO Journal (id, userId, toolType, content, dynamicPromptUsed, aiReferenceEnabled)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      input.id,
      input.userId,
      input.toolType,
      input.content,
      input.dynamicPromptUsed ?? null,
      input.aiReferenceEnabled ? 1 : 0,
    ]
  );

  for (const tag of input.emotionTags) {
    db.run(
      "INSERT INTO JournalEmotionTag (id, journalId, emotion, colorCode, emoji, customWord) VALUES (?, ?, ?, ?, ?, ?)",
      [crypto.randomUUID(), input.id, tag.emotion, tag.colorCode, tag.emoji, tag.customWord ?? null]
    );
  }

  const row = db.query<JournalRow, [string]>("SELECT * FROM Journal WHERE id = ?").get(input.id);
  if (!row) throw new Error(`Failed to create journal: ${input.id}`);
  return rowToJournal(row, getTagsForJournal(input.id));
}

export interface UpdateJournalInput {
  content?: string;
  emotionTags?: Array<{
    emotion: string;
    colorCode: string;
    emoji: string;
    customWord?: string | null;
  }>;
  aiReferenceEnabled?: boolean;
}

/** Updates a journal entry. Replaces emotion tags if provided. */
export function update(id: string, input: UpdateJournalInput): Journal {
  const db = getDb();
  const sets: string[] = ["updatedAt = datetime('now')"];
  const values: unknown[] = [];

  if (input.content !== undefined) {
    sets.push("content = ?");
    values.push(input.content);
  }
  if (input.aiReferenceEnabled !== undefined) {
    sets.push("aiReferenceEnabled = ?");
    values.push(input.aiReferenceEnabled ? 1 : 0);
  }

  values.push(id);
  db.run(
    `UPDATE Journal SET ${sets.join(", ")} WHERE id = ?`,
    values as Parameters<typeof db.run>[1]
  );

  if (input.emotionTags !== undefined) {
    db.run("DELETE FROM JournalEmotionTag WHERE journalId = ?", [id]);
    for (const tag of input.emotionTags) {
      db.run(
        "INSERT INTO JournalEmotionTag (id, journalId, emotion, colorCode, emoji, customWord) VALUES (?, ?, ?, ?, ?, ?)",
        [crypto.randomUUID(), id, tag.emotion, tag.colorCode, tag.emoji, tag.customWord ?? null]
      );
    }
  }

  const row = db.query<JournalRow, [string]>("SELECT * FROM Journal WHERE id = ?").get(id);
  if (!row) throw new Error(`Journal not found: ${id}`);
  return rowToJournal(row, getTagsForJournal(id));
}

/** Deletes a journal and its emotion tags (CASCADE handles tags). */
export function deleteById(id: string): void {
  getDb().run("DELETE FROM Journal WHERE id = ?", [id]);
}

/** Upserts a keyword tree node. Returns the node ID. */
export function upsertTreeNode(userId: string, keyword: string): string {
  const db = getDb();
  const existing = db
    .query<TreeNodeRow, [string, string]>(
      "SELECT * FROM JournalTreeNode WHERE userId = ? AND keyword = ?"
    )
    .get(userId, keyword);

  if (existing) {
    db.run(
      "UPDATE JournalTreeNode SET frequency = frequency + 1, lastSeenAt = datetime('now'), updatedAt = datetime('now') WHERE id = ?",
      [existing.id]
    );
    return existing.id;
  }

  const id = crypto.randomUUID();
  db.run("INSERT INTO JournalTreeNode (id, userId, keyword) VALUES (?, ?, ?)", [
    id,
    userId,
    keyword,
  ]);
  return id;
}

/** Upserts a tree edge between two nodes (co-occurrence). */
export function upsertTreeEdge(fromNodeId: string, toNodeId: string): void {
  const db = getDb();
  const existing = db
    .query<TreeEdgeRow, [string, string]>(
      "SELECT * FROM JournalTreeEdge WHERE fromNodeId = ? AND toNodeId = ?"
    )
    .get(fromNodeId, toNodeId);

  if (existing) {
    db.run("UPDATE JournalTreeEdge SET coOccurrenceCount = coOccurrenceCount + 1 WHERE id = ?", [
      existing.id,
    ]);
  } else {
    db.run("INSERT INTO JournalTreeEdge (id, fromNodeId, toNodeId) VALUES (?, ?, ?)", [
      crypto.randomUUID(),
      fromNodeId,
      toNodeId,
    ]);
  }
}

/** Finds a tree node by its ID. Returns null if not found. */
export function findTreeNodeById(nodeId: string): JournalTreeNode | null {
  const row = getDb()
    .query<TreeNodeRow, [string]>("SELECT * FROM JournalTreeNode WHERE id = ?")
    .get(nodeId);
  if (!row) return null;
  return {
    id: row.id,
    userId: row.userId,
    keyword: row.keyword,
    frequency: row.frequency,
    recencyWeight: row.recencyWeight,
    lastSeenAt: row.lastSeenAt,
    updatedAt: row.updatedAt,
  };
}

/**
 * Returns journals owned by `userId` whose content contains the keyword,
 * newest first, with content truncated to a 150-char preview.
 */
export function listJournalsByKeyword(
  userId: string,
  keyword: string,
  limit = 20
): Array<{ id: string; contentPreview: string; createdAt: string }> {
  const like = `%${keyword.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  return getDb()
    .query<{ id: string; content: string; createdAt: string }, [string, string, number]>(
      `SELECT id, content, createdAt FROM Journal
       WHERE userId = ? AND content LIKE ? ESCAPE '\\'
       ORDER BY createdAt DESC LIMIT ?`
    )
    .all(userId, like, limit)
    .map((r) => ({
      id: r.id,
      contentPreview: r.content.length > 150 ? `${r.content.slice(0, 150)}…` : r.content,
      createdAt: r.createdAt,
    }));
}

/** Returns keyword tree nodes and edges for a user. */
export function getTree(userId: string): { nodes: JournalTreeNode[]; edges: JournalTreeEdge[] } {
  const db = getDb();
  const nodeRows = db
    .query<TreeNodeRow, [string]>(
      "SELECT * FROM JournalTreeNode WHERE userId = ? ORDER BY frequency DESC LIMIT 100"
    )
    .all(userId);

  const nodeIds = nodeRows.map((n) => n.id);
  const nodes: JournalTreeNode[] = nodeRows.map((n) => ({
    id: n.id,
    userId: n.userId,
    keyword: n.keyword,
    frequency: n.frequency,
    recencyWeight: n.recencyWeight,
    lastSeenAt: n.lastSeenAt,
    updatedAt: n.updatedAt,
  }));

  if (nodeIds.length === 0) return { nodes, edges: [] };

  const edgeRows = db
    .query<TreeEdgeRow, []>("SELECT * FROM JournalTreeEdge")
    .all()
    .filter((e) => nodeIds.includes(e.fromNodeId) && nodeIds.includes(e.toNodeId));

  const edges: JournalTreeEdge[] = edgeRows.map((e) => ({
    id: e.id,
    fromNodeId: e.fromNodeId,
    toNodeId: e.toNodeId,
    coOccurrenceCount: e.coOccurrenceCount,
  }));

  return { nodes, edges };
}
