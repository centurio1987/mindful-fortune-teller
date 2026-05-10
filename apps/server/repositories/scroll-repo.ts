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

/** Finds a user's scroll with its chapters (each including their pages). Returns null if no scroll exists. */
export function findByUser(
  userId: string
): (ScrollOfDestiny & { chapters: (ScrollChapter & { pages: ScrollPage[] })[] }) | null {
  const row = getDb()
    .query<ScrollRow, [string]>("SELECT * FROM ScrollOfDestiny WHERE userId = ?")
    .get(userId);
  if (!row) return null;
  const chapters = getChaptersForScroll(row.id).map((chapter) => ({
    ...chapter,
    pages: getPagesForChapter(chapter.id),
  }));
  return { ...rowToScroll(row), chapters };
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

/** Records user reaction to a scroll page.
 *
 * `undefined` for any field means "leave existing value alone" (partial update);
 * pass an explicit `null` to clear it. P027 emotion-only saves should pass
 * `reaction === undefined` to avoid overwriting a later P028 reflection.
 */
export function recordPageReaction(
  pageId: string,
  reaction: ScrollPage["userReaction"] | undefined,
  feedback?: string | null,
  emotion?: string | null
): void {
  const sets: string[] = [];
  const params: (string | null)[] = [];
  if (reaction !== undefined) {
    sets.push("userReaction = ?");
    params.push(reaction);
  }
  if (feedback !== undefined) {
    sets.push("userFeedback = ?");
    params.push(feedback);
  }
  if (emotion !== undefined) {
    sets.push("userEmotion = ?");
    params.push(emotion);
  }
  if (sets.length === 0) return;
  sets.push("readAt = COALESCE(readAt, datetime('now'))");
  params.push(pageId);
  getDb().run(`UPDATE ScrollPage SET ${sets.join(", ")} WHERE id = ?`, params);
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

/** Marks a page as read (sets readAt to now if not already set). */
export function markPageRead(pageId: string): void {
  getDb().run("UPDATE ScrollPage SET readAt = COALESCE(readAt, datetime('now')) WHERE id = ?", [
    pageId,
  ]);
}

/**
 * Returns all chapters for a user's scroll. Optionally filters by chapterType
 * (`prologue | main | sub`).
 */
export function listChaptersByUser(
  userId: string,
  type?: ScrollChapter["chapterType"]
): Array<ScrollChapter & { pageCount: number }> {
  const db = getDb();
  const scroll = db
    .query<ScrollRow, [string]>("SELECT * FROM ScrollOfDestiny WHERE userId = ?")
    .get(userId);
  if (!scroll) return [];

  const rows = type
    ? db
        .query<ChapterRow, [string, string]>(
          "SELECT * FROM ScrollChapter WHERE scrollId = ? AND chapterType = ? ORDER BY chapterOrder ASC"
        )
        .all(scroll.id, type)
    : db
        .query<ChapterRow, [string]>(
          "SELECT * FROM ScrollChapter WHERE scrollId = ? ORDER BY chapterOrder ASC"
        )
        .all(scroll.id);

  const countByChapter = new Map<string, number>();
  const counts = db
    .query<{ chapterId: string; cnt: number }, []>(
      "SELECT chapterId, COUNT(*) AS cnt FROM ScrollPage GROUP BY chapterId"
    )
    .all();
  for (const c of counts) countByChapter.set(c.chapterId, c.cnt);

  return rows.map((r) => ({
    ...rowToChapter(r),
    pageCount: countByChapter.get(r.id) ?? 0,
  }));
}

export interface PageListItem {
  id: string;
  chapterId: string;
  chapterTitle: string;
  contentPreview: string;
  createdAt: string;
  hasUnread: boolean;
}

/**
 * Lists scroll pages for a user with cursor pagination.
 * Joins ScrollChapter for chapterTitle. Theme/keyword filters apply at chapter or content level.
 */
export function listPagesByUser(
  userId: string,
  opts: {
    sort?: "latest" | "theme";
    theme?: string;
    keyword?: string;
    cursor?: string;
    limit?: number;
  }
): { pages: PageListItem[]; nextCursor: string | null } {
  const db = getDb();
  const limit = opts.limit ?? 20;

  const scroll = db
    .query<ScrollRow, [string]>("SELECT * FROM ScrollOfDestiny WHERE userId = ?")
    .get(userId);
  if (!scroll) return { pages: [], nextCursor: null };

  const wheres: string[] = ["c.scrollId = ?"];
  const params: Array<string | number> = [scroll.id];

  if (opts.theme) {
    wheres.push("c.theme = ?");
    params.push(opts.theme);
  }
  if (opts.keyword?.trim()) {
    wheres.push("p.content LIKE ? ESCAPE '\\'");
    const like = `%${opts.keyword.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    params.push(like);
  }
  if (opts.cursor) {
    wheres.push("p.createdAt < ?");
    params.push(opts.cursor);
  }

  const orderBy = opts.sort === "theme" ? "c.theme ASC, p.createdAt DESC" : "p.createdAt DESC";

  const sql = `
    SELECT p.id AS id, p.chapterId AS chapterId, p.content AS content,
           p.createdAt AS createdAt, p.readAt AS readAt, c.title AS chapterTitle
    FROM ScrollPage p
    JOIN ScrollChapter c ON p.chapterId = c.id
    WHERE ${wheres.join(" AND ")}
    ORDER BY ${orderBy}
    LIMIT ?`;
  params.push(limit + 1);

  const rows = db
    .query<
      {
        id: string;
        chapterId: string;
        content: string;
        createdAt: string;
        readAt: string | null;
        chapterTitle: string;
      },
      // biome-ignore lint/suspicious/noExplicitAny: dynamic params length
      any
    >(sql)
    .all(...params);

  const hasMore = rows.length > limit;
  const sliced = hasMore ? rows.slice(0, limit) : rows;
  const last = sliced[sliced.length - 1];
  const nextCursor = hasMore && last ? last.createdAt : null;

  const pages: PageListItem[] = sliced.map((r) => ({
    id: r.id,
    chapterId: r.chapterId,
    chapterTitle: r.chapterTitle,
    contentPreview: r.content.length > 150 ? `${r.content.slice(0, 150)}…` : r.content,
    createdAt: r.createdAt,
    hasUnread: r.readAt === null,
  }));

  return { pages, nextCursor };
}
