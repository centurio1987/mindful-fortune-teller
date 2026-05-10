import { Database } from "bun:sqlite";
// apps/server/services/journal-service.test.ts
import { afterEach, beforeEach, expect, test } from "bun:test";
import { randomUUID } from "node:crypto";
import { setDb } from "../db/database";
import * as journalService from "./journal-service";

const SQL_SCHEMA = `
  CREATE TABLE IF NOT EXISTS User (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
    passwordHash TEXT NOT NULL, birthDate TEXT NOT NULL, birthCalendarType TEXT NOT NULL DEFAULT 'solar',
    birthTime TEXT, birthTimeUnknown INTEGER NOT NULL DEFAULT 0, gender TEXT NOT NULL DEFAULT 'F',
    selectedPartnerId TEXT, onboardingCompleted INTEGER NOT NULL DEFAULT 0,
    onboardingStep TEXT NOT NULL DEFAULT 'partner_select',
    speechTonePreference TEXT NOT NULL DEFAULT 'formal',
    speechToneUserInitiated INTEGER NOT NULL DEFAULT 0,
    createdAt TEXT NOT NULL DEFAULT (datetime('now')), updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS Journal (
    id TEXT PRIMARY KEY, userId TEXT NOT NULL REFERENCES User(id) ON DELETE CASCADE,
    toolType TEXT NOT NULL DEFAULT 'journal', content TEXT NOT NULL DEFAULT '',
    voiceUrl TEXT, photoUrl TEXT, dynamicPromptUsed TEXT,
    aiReferenceEnabled INTEGER NOT NULL DEFAULT 1,
    createdAt TEXT NOT NULL DEFAULT (datetime('now')), updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS JournalEmotionTag (
    id TEXT PRIMARY KEY, journalId TEXT NOT NULL REFERENCES Journal(id) ON DELETE CASCADE,
    emotion TEXT NOT NULL, colorCode TEXT NOT NULL, emoji TEXT NOT NULL,
    customWord TEXT, taggedAt TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS JournalTreeNode (
    id TEXT PRIMARY KEY, userId TEXT NOT NULL REFERENCES User(id) ON DELETE CASCADE,
    keyword TEXT NOT NULL, frequency INTEGER NOT NULL DEFAULT 1,
    recencyWeight REAL NOT NULL DEFAULT 1.0,
    lastSeenAt TEXT NOT NULL DEFAULT (datetime('now')), updatedAt TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(userId, keyword)
  );
  CREATE TABLE IF NOT EXISTS JournalTreeEdge (
    id TEXT PRIMARY KEY, fromNodeId TEXT NOT NULL REFERENCES JournalTreeNode(id) ON DELETE CASCADE,
    toNodeId TEXT NOT NULL REFERENCES JournalTreeNode(id) ON DELETE CASCADE,
    coOccurrenceCount INTEGER NOT NULL DEFAULT 1, UNIQUE(fromNodeId, toNodeId)
  );
  CREATE TABLE IF NOT EXISTS UserMemory (
    id TEXT PRIMARY KEY, userId TEXT NOT NULL REFERENCES User(id) ON DELETE CASCADE,
    memoryType TEXT NOT NULL, category TEXT NOT NULL, content TEXT NOT NULL,
    sourceType TEXT NOT NULL, sourceId TEXT, userConfirmed INTEGER NOT NULL DEFAULT 0,
    recordedAt TEXT NOT NULL DEFAULT (datetime('now')), expiresAt TEXT
  );
`;

let db: Database;
let userId: string;

beforeEach(() => {
  db = new Database(":memory:");
  db.run("PRAGMA foreign_keys = ON;");
  db.run(SQL_SCHEMA);
  setDb(db);

  userId = randomUUID();
  db.run(
    "INSERT INTO User (id, name, email, passwordHash, birthDate, gender) VALUES (?, ?, ?, ?, ?, ?)",
    [userId, "Test", "test@test.com", "hash", "1990-01-01", "F"]
  );
});

afterEach(() => {
  db.close();
});

test("createJournal — creates journal with emotion tags", async () => {
  const journal = await journalService.createJournal(userId, {
    userId,
    toolType: "journal",
    content: "오늘 하루 좋았다",
    emotionTags: [{ emotion: "happy", colorCode: "#FFD700", emoji: "😊" }],
    aiReferenceEnabled: true,
  });

  expect(journal.id).toBeTruthy();
  expect(journal.toolType).toBe("journal");
  expect(journal.content).toBe("오늘 하루 좋았다");
  expect(journal.emotionTags).toHaveLength(1);
  expect(journal.emotionTags[0]?.emotion).toBe("happy");
  expect(journal.aiReferenceEnabled).toBe(true);
});

test("updateJournal — updates content and emotion tags", async () => {
  const journal = await journalService.createJournal(userId, {
    userId,
    toolType: "journal",
    content: "원본 내용",
    emotionTags: [],
    aiReferenceEnabled: true,
  });

  const updated = await journalService.updateJournal(journal.id, userId, {
    content: "수정된 내용",
    emotionTags: [{ emotion: "calm", colorCode: "#90EE90", emoji: "🌿" }],
  });

  expect(updated.content).toBe("수정된 내용");
  expect(updated.emotionTags).toHaveLength(1);
  expect(updated.emotionTags[0]?.emotion).toBe("calm");
});

test("updateJournal — throws JOURNAL_NOT_FOUND for unknown id", async () => {
  await expect(
    journalService.updateJournal("nonexistent", userId, { content: "test" })
  ).rejects.toMatchObject({ code: "JOURNAL_NOT_FOUND" });
});

test("updateJournal — throws AUTH_INVALID for wrong user", async () => {
  const journal = await journalService.createJournal(userId, {
    userId,
    toolType: "journal",
    content: "내용",
    emotionTags: [],
    aiReferenceEnabled: false,
  });

  await expect(
    journalService.updateJournal(journal.id, "other-user-id", { content: "hack" })
  ).rejects.toMatchObject({ code: "AUTH_INVALID" });
});

test("deleteJournal — deletes existing journal", async () => {
  const journal = await journalService.createJournal(userId, {
    userId,
    toolType: "letter",
    content: "편지 내용",
    emotionTags: [],
    aiReferenceEnabled: false,
  });

  await journalService.deleteJournal(journal.id, userId);

  expect(() => journalService.getJournalById(journal.id, userId)).toThrow();
});

test("deleteJournal — throws AUTH_INVALID for wrong user", async () => {
  const journal = await journalService.createJournal(userId, {
    userId,
    toolType: "journal",
    content: "내용",
    emotionTags: [],
    aiReferenceEnabled: false,
  });

  await expect(journalService.deleteJournal(journal.id, "wrong-user")).rejects.toMatchObject({
    code: "AUTH_INVALID",
  });
});

test("getJournalById — returns journal for correct owner", async () => {
  const journal = await journalService.createJournal(userId, {
    userId,
    toolType: "self_compassion",
    content: "자기 공감 내용",
    emotionTags: [],
    aiReferenceEnabled: true,
  });

  const found = journalService.getJournalById(journal.id, userId);
  expect(found.id).toBe(journal.id);
  expect(found.toolType).toBe("self_compassion");
});
