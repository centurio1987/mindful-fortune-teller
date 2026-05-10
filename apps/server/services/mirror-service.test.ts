import { Database } from "bun:sqlite";
// apps/server/services/mirror-service.test.ts
import { afterEach, beforeEach, expect, test } from "bun:test";
import { randomUUID } from "node:crypto";
import { setDb } from "../db/database";
import * as mirrorService from "./mirror-service";

const SQL_SCHEMA = `
  CREATE TABLE IF NOT EXISTS User (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
    passwordHash TEXT NOT NULL, birthDate TEXT NOT NULL, gender TEXT NOT NULL DEFAULT 'F',
    onboardingStep TEXT NOT NULL DEFAULT 'partner_select',
    onboardingCompleted INTEGER NOT NULL DEFAULT 0,
    speechTonePreference TEXT NOT NULL DEFAULT 'formal',
    speechToneUserInitiated INTEGER NOT NULL DEFAULT 0,
    createdAt TEXT NOT NULL DEFAULT (datetime('now')), updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS Mirror (
    id TEXT PRIMARY KEY, userId TEXT NOT NULL UNIQUE REFERENCES User(id) ON DELETE CASCADE,
    nickname TEXT, selfIntroduction TEXT, clarityScore REAL NOT NULL DEFAULT 0.0,
    createdAt TEXT NOT NULL DEFAULT (datetime('now')), updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS MirrorTag (
    id TEXT PRIMARY KEY, mirrorId TEXT NOT NULL REFERENCES Mirror(id) ON DELETE CASCADE,
    area TEXT NOT NULL CHECK(area IN ('important_people', 'life_scene', 'compass', 'nowadays')),
    content TEXT NOT NULL, sourceType TEXT NOT NULL CHECK(sourceType IN ('user_direct', 'ai_suggestion', 'value_clarification')),
    isActive INTEGER NOT NULL DEFAULT 1, userConfirmed INTEGER NOT NULL DEFAULT 0,
    clarityDecayAt TEXT,
    createdAt TEXT NOT NULL DEFAULT (datetime('now')), updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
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

test("getMirror — creates mirror on first access", () => {
  const mirror = mirrorService.getMirror(userId);

  expect(mirror.id).toBeTruthy();
  expect(mirror.userId).toBe(userId);
  expect(mirror.clarityScore).toBe(0);
  expect(mirror.tags).toHaveLength(0);
});

test("getMirror — returns same mirror on second access", () => {
  const first = mirrorService.getMirror(userId);
  const second = mirrorService.getMirror(userId);

  expect(first.id).toBe(second.id);
});

test("addTag — adds tag and updates clarity score", () => {
  const tag = mirrorService.addTag(userId, "important_people", "가장 친한 친구", "user_direct");

  expect(tag.area).toBe("important_people");
  expect(tag.content).toBe("가장 친한 친구");
  expect(tag.userConfirmed).toBe(true); // user_direct → auto-confirmed
  expect(tag.clarityDecayAt).toBeNull(); // not nowadays area

  const mirror = mirrorService.getMirror(userId);
  expect(mirror.clarityScore).toBeGreaterThan(0);
});

test("addTag — nowadays area gets clarity decay timestamp", () => {
  const tag = mirrorService.addTag(userId, "nowadays", "요즘 독서 중", "user_direct");

  expect(tag.clarityDecayAt).toBeTruthy(); // should have expiry
});

test("addTag — ai_suggestion tag is not auto-confirmed", () => {
  const tag = mirrorService.addTag(userId, "compass", "성장", "ai_suggestion");

  expect(tag.userConfirmed).toBe(false);
});

test("removeTag — deactivates a tag", () => {
  const tag = mirrorService.addTag(userId, "life_scene", "첫 직장", "user_direct");
  mirrorService.removeTag(tag.id, userId);

  const mirror = mirrorService.getMirror(userId);
  const found = mirror.tags.find((t) => t.id === tag.id);
  expect(found).toBeUndefined(); // deactivated tags not returned
});

test("removeTag — throws AUTH_INVALID for wrong user", () => {
  const tag = mirrorService.addTag(userId, "life_scene", "내용", "user_direct");

  expect(() => mirrorService.removeTag(tag.id, "other-user")).toThrow();
});

test("confirmTag — sets userConfirmed to true", () => {
  const tag = mirrorService.addTag(userId, "compass", "용기", "ai_suggestion");
  expect(tag.userConfirmed).toBe(false);

  const confirmed = mirrorService.confirmTag(tag.id, userId);
  expect(confirmed.userConfirmed).toBe(true);
});

test("updateMirrorBase — updates nickname and selfIntroduction", () => {
  mirrorService.updateMirrorBase(userId, {
    nickname: "달빛",
    selfIntroduction: "조용히 성장하는 사람",
  });

  const mirror = mirrorService.getMirror(userId);
  expect(mirror.nickname).toBe("달빛");
  expect(mirror.selfIntroduction).toBe("조용히 성장하는 사람");
});
