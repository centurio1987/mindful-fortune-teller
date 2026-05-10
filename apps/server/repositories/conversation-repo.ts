import type { Conversation, Message } from "@wrtn/shared";
// apps/server/repositories/conversation-repo.ts — Conversation + Message SQL queries
import { getDb } from "../db/database";

// ── Row types ──────────────────────────────────────────────

interface ConversationRow {
  id: string;
  userId: string;
  partnerId: string;
  conversationType: string;
  status: string;
  startedAt: string;
  endedAt: string | null;
}

interface MessageRow {
  id: string;
  conversationId: string;
  role: string;
  content: string;
  isMemoryQuote: number;
  quotedMemoryId: string | null;
  linkedFortuneId: string | null;
  sentAt: string;
}

function rowToConversation(row: ConversationRow): Conversation {
  return {
    id: row.id,
    userId: row.userId,
    partnerId: row.partnerId,
    conversationType: row.conversationType as Conversation["conversationType"],
    status: row.status as Conversation["status"],
    startedAt: row.startedAt,
    endedAt: row.endedAt,
  };
}

function rowToMessage(row: MessageRow): Message {
  return {
    id: row.id,
    conversationId: row.conversationId,
    role: row.role as Message["role"],
    content: row.content,
    isMemoryQuote: row.isMemoryQuote === 1,
    quotedMemoryId: row.quotedMemoryId,
    linkedFortuneId: row.linkedFortuneId,
    sentAt: row.sentAt,
  };
}

export interface CreateConversationInput {
  id: string;
  userId: string;
  partnerId: string;
  conversationType: Conversation["conversationType"];
  linkedFortuneId?: string | null;
}

/** Creates a new conversation session. */
export function createConversation(input: CreateConversationInput): Conversation {
  const db = getDb();
  db.run("INSERT INTO Conversation (id, userId, partnerId, conversationType) VALUES (?, ?, ?, ?)", [
    input.id,
    input.userId,
    input.partnerId,
    input.conversationType,
  ]);
  const row = db
    .query<ConversationRow, [string]>("SELECT * FROM Conversation WHERE id = ?")
    .get(input.id);
  if (!row) throw new Error(`Failed to create conversation: ${input.id}`);
  return rowToConversation(row);
}

/** Finds a conversation by ID. Returns null if not found. */
export function findConversationById(id: string): Conversation | null {
  const row = getDb()
    .query<ConversationRow, [string]>("SELECT * FROM Conversation WHERE id = ?")
    .get(id);
  return row ? rowToConversation(row) : null;
}

/** Updates conversation type. */
export function updateConversationType(id: string, type: Conversation["conversationType"]): void {
  getDb().run("UPDATE Conversation SET conversationType = ? WHERE id = ?", [type, id]);
}

/** Returns all messages for a conversation, ordered by sentAt ASC. */
export function getMessages(conversationId: string, limit = 50, cursorSentAt?: string): Message[] {
  const db = getDb();
  if (cursorSentAt) {
    return db
      .query<MessageRow, [string, string, number]>(
        "SELECT * FROM Message WHERE conversationId = ? AND sentAt < ? ORDER BY sentAt ASC LIMIT ?"
      )
      .all(conversationId, cursorSentAt, limit)
      .map(rowToMessage);
  }
  return db
    .query<MessageRow, [string, number]>(
      "SELECT * FROM Message WHERE conversationId = ? ORDER BY sentAt ASC LIMIT ?"
    )
    .all(conversationId, limit)
    .map(rowToMessage);
}

/** Returns the last N messages for context building. */
export function getRecentMessages(conversationId: string, limit = 20): Message[] {
  return getDb()
    .query<MessageRow, [string, number]>(
      "SELECT * FROM Message WHERE conversationId = ? ORDER BY sentAt DESC LIMIT ?"
    )
    .all(conversationId, limit)
    .map(rowToMessage)
    .reverse();
}

export interface SaveMessageInput {
  id: string;
  conversationId: string;
  role: "user" | "ai";
  content: string;
  isMemoryQuote?: boolean;
  quotedMemoryId?: string | null;
  linkedFortuneId?: string | null;
}

/** Saves a single message. */
export function saveMessage(input: SaveMessageInput): Message {
  const db = getDb();
  db.run(
    "INSERT INTO Message (id, conversationId, role, content, isMemoryQuote, quotedMemoryId, linkedFortuneId) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [
      input.id,
      input.conversationId,
      input.role,
      input.content,
      input.isMemoryQuote ? 1 : 0,
      input.quotedMemoryId ?? null,
      input.linkedFortuneId ?? null,
    ]
  );
  const row = db.query<MessageRow, [string]>("SELECT * FROM Message WHERE id = ?").get(input.id);
  if (!row) throw new Error(`Failed to save message: ${input.id}`);
  return rowToMessage(row);
}
