import { Database } from "bun:sqlite";
// apps/server/repositories/scroll-repo.test.ts
import { afterEach, beforeEach, expect, test } from "bun:test";
import { randomUUID } from "node:crypto";
import { setDb } from "../db/database";
import * as scrollRepo from "./scroll-repo";

const SQL_SCHEMA = `
  CREATE TABLE IF NOT EXISTS User (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
    passwordHash TEXT NOT NULL, birthDate TEXT NOT NULL, gender TEXT NOT NULL DEFAULT 'F',
    onboardingStep TEXT NOT NULL DEFAULT 'partner_select',
    onboardingCompleted INTEGER NOT NULL DEFAULT 0,
    speechTonePreference TEXT NOT NULL DEFAULT 'formal',
    speechToneUserInitiated INTEGER NOT NULL DEFAULT 0,
    selectedPartnerId TEXT,
    createdAt TEXT NOT NULL DEFAULT (datetime('now')), updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS AIPartner (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, nameEn TEXT NOT NULL, description TEXT NOT NULL,
    illustrationUrl TEXT NOT NULL, personalityTone TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS ScrollOfDestiny (
    id TEXT PRIMARY KEY, userId TEXT NOT NULL UNIQUE REFERENCES User(id) ON DELETE CASCADE,
    partnerId TEXT NOT NULL, hasPrologueChapter INTEGER NOT NULL DEFAULT 0,
    createdAt TEXT NOT NULL DEFAULT (datetime('now')), updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS ScrollChapter (
    id TEXT PRIMARY KEY, scrollId TEXT NOT NULL REFERENCES ScrollOfDestiny(id) ON DELETE CASCADE,
    parentChapterId TEXT REFERENCES ScrollChapter(id),
    chapterType TEXT NOT NULL CHECK(chapterType IN ('prologue', 'main', 'sub')),
    title TEXT NOT NULL, theme TEXT, chapterOrder INTEGER NOT NULL DEFAULT 0,
    createdAt TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS ScrollPage (
    id TEXT PRIMARY KEY, chapterId TEXT NOT NULL REFERENCES ScrollChapter(id) ON DELETE CASCADE,
    content TEXT NOT NULL, branchingSection TEXT, userReaction TEXT,
    userFeedback TEXT, userEmotion TEXT, sourceConversationId TEXT,
    notificationSent INTEGER NOT NULL DEFAULT 0,
    createdAt TEXT NOT NULL DEFAULT (datetime('now')), readAt TEXT
  );
`;

let db: Database;
let userId: string;
let partnerId: string;

beforeEach(() => {
  db = new Database(":memory:");
  db.run("PRAGMA foreign_keys = ON;");
  db.run(SQL_SCHEMA);
  setDb(db);

  userId = randomUUID();
  partnerId = randomUUID();
  db.run(
    "INSERT INTO User (id, name, email, passwordHash, birthDate, selectedPartnerId) VALUES (?, ?, ?, ?, ?, ?)",
    [userId, "Test", "test@test.com", "hash", "1990-01-01", partnerId]
  );
  db.run(
    "INSERT INTO AIPartner (id, name, nameEn, description, illustrationUrl, personalityTone) VALUES (?, ?, ?, ?, ?, ?)",
    [partnerId, "아라", "Ara", "설명", "/img.png", "따뜻함"]
  );
});

afterEach(() => {
  db.close();
});

test("createScroll — creates a scroll for user", () => {
  const scroll = scrollRepo.createScroll(userId, partnerId);

  expect(scroll.id).toBeTruthy();
  expect(scroll.userId).toBe(userId);
  expect(scroll.partnerId).toBe(partnerId);
  expect(scroll.hasPrologueChapter).toBe(false);
});

test("findByUser — returns null when no scroll exists", () => {
  const result = scrollRepo.findByUser(userId);
  expect(result).toBeNull();
});

test("findByUser — returns scroll with chapters", () => {
  const scroll = scrollRepo.createScroll(userId, partnerId);
  scrollRepo.createChapter({
    scrollId: scroll.id,
    chapterType: "prologue",
    title: "서두",
    chapterOrder: 0,
  });

  const result = scrollRepo.findByUser(userId);
  expect(result).not.toBeNull();
  expect(result?.chapters).toHaveLength(1);
  expect(result?.chapters[0]?.chapterType).toBe("prologue");
});

test("createChapter — creates a chapter under a scroll", () => {
  const scroll = scrollRepo.createScroll(userId, partnerId);
  const chapter = scrollRepo.createChapter({
    scrollId: scroll.id,
    chapterType: "prologue",
    title: "서두",
    chapterOrder: 0,
  });

  expect(chapter.id).toBeTruthy();
  expect(chapter.chapterType).toBe("prologue");
  expect(chapter.title).toBe("서두");
});

test("createPage — creates a page under a chapter", () => {
  const scroll = scrollRepo.createScroll(userId, partnerId);
  const chapter = scrollRepo.createChapter({
    scrollId: scroll.id,
    chapterType: "prologue",
    title: "서두",
    chapterOrder: 0,
  });

  const page = scrollRepo.createPage({
    chapterId: chapter.id,
    content: "이야기가 시작되었다...",
    branchingSection: "당신의 선택은?",
  });

  expect(page.id).toBeTruthy();
  expect(page.content).toBe("이야기가 시작되었다...");
  expect(page.branchingSection).toBe("당신의 선택은?");
  expect(page.userReaction).toBeNull();
});

test("findChapterById — returns chapter with pages", () => {
  const scroll = scrollRepo.createScroll(userId, partnerId);
  const chapter = scrollRepo.createChapter({
    scrollId: scroll.id,
    chapterType: "main",
    title: "첫 챕터",
    chapterOrder: 1,
  });
  scrollRepo.createPage({ chapterId: chapter.id, content: "내용 1" });
  scrollRepo.createPage({ chapterId: chapter.id, content: "내용 2" });

  const result = scrollRepo.findChapterById(chapter.id);
  expect(result?.pages).toHaveLength(2);
});

test("recordPageReaction — records user reaction on a page", () => {
  const scroll = scrollRepo.createScroll(userId, partnerId);
  const chapter = scrollRepo.createChapter({
    scrollId: scroll.id,
    chapterType: "prologue",
    title: "서두",
    chapterOrder: 0,
  });
  const page = scrollRepo.createPage({ chapterId: chapter.id, content: "내용" });

  scrollRepo.recordPageReaction(page.id, "accept", "좋아요", "happy");

  const updated = scrollRepo.findPageById(page.id);
  expect(updated?.userReaction).toBe("accept");
  expect(updated?.userFeedback).toBe("좋아요");
  expect(updated?.userEmotion).toBe("happy");
  expect(updated?.readAt).toBeTruthy();
});

test("markHasPrologue — sets hasPrologueChapter to true", () => {
  const scroll = scrollRepo.createScroll(userId, partnerId);
  expect(scroll.hasPrologueChapter).toBe(false);

  scrollRepo.markHasPrologue(scroll.id);

  const updated = scrollRepo.findScrollById(scroll.id);
  expect(updated?.hasPrologueChapter).toBe(true);
});
