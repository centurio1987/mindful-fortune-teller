import type { ScrollChapter, ScrollOfDestiny, ScrollPage } from "@wrtn/shared";
// apps/server/repositories/scroll-repo.ts — ScrollOfDestiny + ScrollChapter + ScrollPage SQL queries
import { getDb } from "../db/database";

// ── Row types ──────────────────────────────────────────────

interface ScrollRow {
  id: string;
  userId: string;
  partnerId: string;
  hasPrologueChapter: number;
  createdAt: string;
  updatedAt: string;
}

interface ChapterRow {
  id: string;
  scrollId: string;
  parentChapterId: string | null;
  chapterType: string;
  title: string;
  theme: string | null;
  chapterOrder: number;
  createdAt: string;
}

interface PageRow {
  id: string;
  chapterId: string;
  content: string;
  branchingSection: string | null;
  userReaction: string | null;
  userFeedback: string | null;
  userEmotion: string | null;
  sourceConversationId: string | null;
  notificationSent: number;
  createdAt: string;
  readAt: string | null;
}

function rowToScroll(row: ScrollRow): ScrollOfDestiny {
  return {
    id: row.id,
    userId: row.userId,
    partnerId: row.partnerId,
    hasPrologueChapter: row.hasPrologueChapter === 1,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function rowToChapter(row: ChapterRow): ScrollChapter {
  return {
    id: row.id,
    scrollId: row.scrollId,
    parentChapterId: row.parentChapterId,
    chapterType: row.chapterType as ScrollChapter["chapterType"],
    title: row.title,
    theme: row.theme,
    chapterOrder: row.chapterOrder,
    createdAt: row.createdAt,
  };
}

function rowToPage(row: PageRow): ScrollPage {
  return {
    id: row.id,
    chapterId: row.chapterId,
    content: row.content,
    branchingSection: row.branchingSection,
    userReaction: row.userReaction as ScrollPage["userReaction"],
    userFeedback: row.userFeedback,
    userEmotion: row.userEmotion,
    sourceConversationId: row.sourceConversationId,
    notificationSent: row.notificationSent === 1,
    createdAt: row.createdAt,
    readAt: row.readAt,
  };
}

function getPagesForChapter(chapterId: string): ScrollPage[] {
  return getDb()
    .query<PageRow, [string]>("SELECT * FROM ScrollPage WHERE chapterId = ? ORDER BY createdAt ASC")
    .all(chapterId)
    .map(rowToPage);
}

function getChaptersForScroll(scrollId: string): ScrollChapter[] {
  return getDb()
    .query<ChapterRow, [string]>(
      "SELECT * FROM ScrollChapter WHERE scrollId = ? ORDER BY chapterOrder ASC"
    )
    .all(scrollId)
    .map(rowToChapter);
}

/** Finds a user's scroll with its chapters. Returns null if no scroll exists. */
export function findByUser(
  userId: string
): (ScrollOfDestiny & { chapters: ScrollChapter[] }) | null {
  const row = getDb()
    .query<ScrollRow, [string]>("SELECT * FROM ScrollOfDestiny WHERE userId = ?")
    .get(userId);
  if (!row) return null;
  return { ...rowToScroll(row), chapters: getChaptersForScroll(row.id) };
}

/** Finds a single chapter with its pages. Returns null if not found. */
export function findChapterById(id: string): (ScrollChapter & { pages: ScrollPage[] }) | null {
  const row = getDb()
    .query<ChapterRow, [string]>("SELECT * FROM ScrollChapter WHERE id = ?")
    .get(id);
  if (!row) return null;
  return { ...rowToChapter(row), pages: getPagesForChapter(id) };
}

/** Finds a scroll by ID. */
export function findScrollById(id: string): ScrollOfDestiny | null {
  const row = getDb()
    .query<ScrollRow, [string]>("SELECT * FROM ScrollOfDestiny WHERE id = ?")
    .get(id);
  return row ? rowToScroll(row) : null;
}

/** Creates a new scroll for a user. */
export function createScroll(userId: string, partnerId: string): ScrollOfDestiny {
  const db = getDb();
  const id = crypto.randomUUID();
  db.run("INSERT INTO ScrollOfDestiny (id, userId, partnerId) VALUES (?, ?, ?)", [
    id,
    userId,
    partnerId,
  ]);
  const row = db.query<ScrollRow, [string]>("SELECT * FROM ScrollOfDestiny WHERE id = ?").get(id);
  if (!row) throw new Error(`Failed to create scroll: ${id}`);
  return rowToScroll(row);
}

export interface CreateChapterInput {
  scrollId: string;
  parentChapterId?: string | null;
  chapterType: ScrollChapter["chapterType"];
  title: string;
  theme?: string | null;
  chapterOrder: number;
}

/** Creates a new chapter. */
export function createChapter(input: CreateChapterInput): ScrollChapter {
  const db = getDb();
  const id = crypto.randomUUID();
  db.run(
    "INSERT INTO ScrollChapter (id, scrollId, parentChapterId, chapterType, title, theme, chapterOrder) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [
      id,
      input.scrollId,
      input.parentChapterId ?? null,
      input.chapterType,
      input.title,
      input.theme ?? null,
      input.chapterOrder,
    ]
  );
  const row = db.query<ChapterRow, [string]>("SELECT * FROM ScrollChapter WHERE id = ?").get(id);
  if (!row) throw new Error(`Failed to create chapter: ${id}`);
  return rowToChapter(row);
}

/** Marks scroll as having a prologue chapter. */
export function markHasPrologue(scrollId: string): void {
  getDb().run(
    "UPDATE ScrollOfDestiny SET hasPrologueChapter = 1, updatedAt = datetime('now') WHERE id = ?",
    [scrollId]
  );
}

export interface CreatePageInput {
  chapterId: string;
  content: string;
  branchingSection?: string | null;
  sourceConversationId?: string | null;
}

/** Creates a new scroll page. */
export function createPage(input: CreatePageInput): ScrollPage {
  const db = getDb();
  const id = crypto.randomUUID();
  db.run(
    "INSERT INTO ScrollPage (id, chapterId, content, branchingSection, sourceConversationId) VALUES (?, ?, ?, ?, ?)",
    [
      id,
      input.chapterId,
      input.content,
      input.branchingSection ?? null,
      input.sourceConversationId ?? null,
    ]
  );
  const row = db.query<PageRow, [string]>("SELECT * FROM ScrollPage WHERE id = ?").get(id);
  if (!row) throw new Error(`Failed to create page: ${id}`);
  return rowToPage(row);
}

/** Records user reaction to a scroll page. */
export function recordPageReaction(
  pageId: string,
  reaction: ScrollPage["userReaction"],
  feedback?: string | null,
  emotion?: string | null
): void {
  getDb().run(
    "UPDATE ScrollPage SET userReaction = ?, userFeedback = ?, userEmotion = ?, readAt = COALESCE(readAt, datetime('now')) WHERE id = ?",
    [reaction, feedback ?? null, emotion ?? null, pageId]
  );
}

/** Finds a page by ID. */
export function findPageById(id: string): ScrollPage | null {
  const row = getDb().query<PageRow, [string]>("SELECT * FROM ScrollPage WHERE id = ?").get(id);
  return row ? rowToPage(row) : null;
}

/** Marks a page notification as sent. */
export function markNotificationSent(pageId: string): void {
  getDb().run("UPDATE ScrollPage SET notificationSent = 1 WHERE id = ?", [pageId]);
}
