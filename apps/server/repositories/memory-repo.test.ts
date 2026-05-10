import { Database } from "bun:sqlite";
// apps/server/repositories/memory-repo.test.ts
import { afterEach, beforeEach, expect, test } from "bun:test";
import { randomUUID } from "node:crypto";
import { setDb } from "../db/database";
import * as memoryRepo from "./memory-repo";

const SQL_SCHEMA = `
  CREATE TABLE IF NOT EXISTS User (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
    passwordHash TEXT NOT NULL, birthDate TEXT NOT NULL,
    gender TEXT NOT NULL DEFAULT 'F',
    onboardingStep TEXT NOT NULL DEFAULT 'partner_select',
    onboardingCompleted INTEGER NOT NULL DEFAULT 0,
    speechTonePreference TEXT NOT NULL DEFAULT 'formal',
    speechToneUserInitiated INTEGER NOT NULL DEFAULT 0,
    createdAt TEXT NOT NULL DEFAULT (datetime('now')), updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS UserMemory (
    id TEXT PRIMARY KEY, userId TEXT NOT NULL REFERENCES User(id) ON DELETE CASCADE,
    memoryType TEXT NOT NULL CHECK(memoryType IN ('basic_info', 'daily_context', 'growth_narrative')),
    category TEXT NOT NULL CHECK(category IN ('nickname', 'important_people', 'life_scene', 'compass', 'nowadays')),
    content TEXT NOT NULL, sourceType TEXT NOT NULL CHECK(sourceType IN ('conversation', 'journal', 'user_direct')),
    sourceId TEXT, userConfirmed INTEGER NOT NULL DEFAULT 0,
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
  db.run("INSERT INTO User (id, name, email, passwordHash, birthDate) VALUES (?, ?, ?, ?, ?)", [
    userId,
    "Test",
    "test@test.com",
    "hash",
    "1990-01-01",
  ]);
});

afterEach(() => {
  db.close();
});

test("create — creates a memory record", () => {
  const memory = memoryRepo.create({
    id: randomUUID(),
    userId,
    memoryType: "daily_context",
    category: "nowadays",
    content: "요즘 직장이 바쁨",
    sourceType: "conversation",
  });

  expect(memory.id).toBeTruthy();
  expect(memory.userId).toBe(userId);
  expect(memory.memoryType).toBe("daily_context");
  expect(memory.category).toBe("nowadays");
  expect(memory.userConfirmed).toBe(false);
});

test("listByUser — returns all non-expired memories", () => {
  memoryRepo.create({
    id: randomUUID(),
    userId,
    memoryType: "basic_info",
    category: "nickname",
    content: "별명 테스트",
    sourceType: "user_direct",
  });
  memoryRepo.create({
    id: randomUUID(),
    userId,
    memoryType: "daily_context",
    category: "nowadays",
    content: "요즘 바쁨",
    sourceType: "conversation",
  });

  const memories = memoryRepo.listByUser(userId);
  expect(memories).toHaveLength(2);
});

test("listByUser — excludes expired memories", () => {
  memoryRepo.create({
    id: randomUUID(),
    userId,
    memoryType: "daily_context",
    category: "nowadays",
    content: "오래된 기억",
    sourceType: "conversation",
    expiresAt: "2020-01-01T00:00:00.000Z", // expired
  });

  const memories = memoryRepo.listByUser(userId);
  expect(memories).toHaveLength(0);
});

test("deleteById — removes the memory record", () => {
  const memory = memoryRepo.create({
    id: randomUUID(),
    userId,
    memoryType: "growth_narrative",
    category: "life_scene",
    content: "인생 장면",
    sourceType: "user_direct",
  });

  memoryRepo.deleteById(memory.id);

  const found = memoryRepo.findById(memory.id);
  expect(found).toBeNull();
});

test("confirmMemory — sets userConfirmed to true", () => {
  const memory = memoryRepo.create({
    id: randomUUID(),
    userId,
    memoryType: "daily_context",
    category: "important_people",
    content: "중요한 사람",
    sourceType: "conversation",
    userConfirmed: false,
  });

  expect(memory.userConfirmed).toBe(false);
  memoryRepo.confirmMemory(memory.id);

  const confirmed = memoryRepo.findById(memory.id);
  expect(confirmed?.userConfirmed).toBe(true);
});
