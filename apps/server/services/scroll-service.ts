// apps/server/services/scroll-service.ts — Scroll of Destiny business logic
import Anthropic from "@anthropic-ai/sdk";
import type { ScrollChapter, ScrollOfDestiny, ScrollPage } from "@wrtn/shared";
import { buildScrollPagePrompt, parseScrollPageResponse } from "../prompts/scroll-page";
import * as memoryRepo from "../repositories/memory-repo";
import * as partnerRepo from "../repositories/partner-repo";
import * as scrollRepo from "../repositories/scroll-repo";
import * as userRepo from "../repositories/user-repo";
import { advanceOnboardingStep } from "./user-service";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

/** Returns the user's scroll with chapters and their pages. */
export function getScroll(
  userId: string
): (ScrollOfDestiny & { chapters: (ScrollChapter & { pages: ScrollPage[] })[] }) | null {
  return scrollRepo.findByUser(userId);
}

/** Creates a scroll for a user (first time). */
export function initializeScroll(userId: string): ScrollOfDestiny & { chapters: ScrollChapter[] } {
  const user = userRepo.findById(userId);
  const partnerId = user?.selectedPartnerId;
  if (!partnerId) {
    throw Object.assign(new Error("No partner selected"), {
      code: "PARTNER_NOT_FOUND",
      status: 404,
    });
  }

  const existing = scrollRepo.findByUser(userId);
  if (existing) return existing;

  const scroll = scrollRepo.createScroll(userId, partnerId);
  return { ...scroll, chapters: [] };
}

/**
 * Initializes scroll + generates prologue page (S-SD-1).
 * Called once during onboarding after first fortune is revealed.
 * Marks the user's onboarding as completed per S-FC §이탈·재개 정책 (line 97):
 * "운명의 서 서두 챕터 작성 이후 이탈한 경우 → 메인 안착, 첫만남 종료".
 */
export async function initScrollWithPrologue(userId: string): Promise<ScrollPage> {
  const page = await triggerNewPage(userId, null, "온보딩 완료 — 타고난 운명의 서두");
  advanceOnboardingStep(userId, "completed");
  return page;
}

/** Returns a chapter with its pages. Ownership verified via scroll lookup. */
export function getChapter(
  chapterId: string,
  userId: string
): ScrollChapter & { pages: ScrollPage[] } {
  const chapter = scrollRepo.findChapterById(chapterId);
  if (!chapter) {
    throw Object.assign(new Error("Chapter not found"), {
      code: "SCROLL_CHAPTER_NOT_FOUND",
      status: 404,
    });
  }

  // Verify ownership
  const scroll = scrollRepo.findScrollById(chapter.scrollId);
  if (!scroll || scroll.userId !== userId) {
    throw Object.assign(new Error("Not authorized"), { code: "AUTH_INVALID", status: 403 });
  }

  return chapter;
}

/**
 * Triggers generation of a new scroll page via Claude API.
 * Called when a conversation's scrollSuggestion.triggered = true.
 */
export async function triggerNewPage(
  userId: string,
  conversationId: string | null,
  triggerEventName: string | null
): Promise<ScrollPage> {
  // Get or create scroll
  let scrollData = scrollRepo.findByUser(userId);
  if (!scrollData) {
    const user = userRepo.findById(userId);
    const partnerId = user?.selectedPartnerId;
    if (!partnerId) {
      throw Object.assign(new Error("No partner selected"), {
        code: "PARTNER_NOT_FOUND",
        status: 404,
      });
    }
    const scroll = scrollRepo.createScroll(userId, partnerId);
    scrollData = { ...scroll, chapters: [] };
  }

  // Find or create the active chapter (prologue if first, or latest main chapter)
  let activeChapter: ScrollChapter;
  if (scrollData.chapters.length === 0) {
    // Create prologue chapter
    activeChapter = scrollRepo.createChapter({
      scrollId: scrollData.id,
      chapterType: "prologue",
      title: "서두",
      theme: "etc",
      chapterOrder: 0,
    });
    scrollRepo.markHasPrologue(scrollData.id);
  } else {
    // Use latest chapter
    const latest = scrollData.chapters[scrollData.chapters.length - 1];
    if (!latest) throw new Error("No chapter found");
    activeChapter = latest;
  }

  // Get chapter with pages for context
  const chapterWithPages = scrollRepo.findChapterById(activeChapter.id);
  const previousPages = (chapterWithPages?.pages ?? []).slice(-3).map((p) => ({
    content: p.content,
    userReaction: p.userReaction,
  }));

  // Build context
  const partner = partnerRepo.findById(scrollData.partnerId);
  const memories = memoryRepo.listByUser(userId);
  const memoryContext = memories
    .slice(0, 3)
    .map((m) => m.content)
    .join("; ");

  const promptStr = buildScrollPagePrompt({
    partnerName: partner?.name ?? "AI",
    partnerPersonalityTone: partner?.personalityTone ?? "따뜻하고 공감적",
    chapterTheme: activeChapter.theme,
    chapterType: activeChapter.chapterType,
    previousPages,
    triggerConversationSummary: triggerEventName ?? "대화 중 의미있는 인생 이야기가 포착됨",
    memoryContext,
  });

  let output: { content: string; branchingSection: string | null };
  try {
    const response = await anthropic.messages.create({
      model: "claude-opus-4-5",
      max_tokens: 1024,
      messages: [{ role: "user", content: promptStr }],
    });

    const rawText = response.content
      .filter((b) => b.type === "text")
      .map((b) => (b as { type: "text"; text: string }).text)
      .join("");

    output = parseScrollPageResponse(rawText);
  } catch (err) {
    console.error("[scroll-service] Claude API error", (err as Error).message);
    output = {
      content:
        "이 순간, 당신의 이야기는 새로운 장을 열고 있었다. 아직 이름 붙이기 어려운 감정들이 천천히 형태를 갖추기 시작했다.",
      branchingSection: null,
    };
  }

  // Save the new page
  const page = scrollRepo.createPage({
    chapterId: activeChapter.id,
    content: output.content,
    branchingSection: output.branchingSection,
    sourceConversationId: conversationId,
  });

  return page;
}

/** Records user reaction to a scroll page. Any field set to `undefined`
 * is left untouched in storage (partial update — see scroll-repo). */
export function recordPageReaction(
  pageId: string,
  userId: string,
  reaction: ScrollPage["userReaction"] | undefined,
  feedback?: string | null,
  emotion?: string | null
): void {
  const page = scrollRepo.findPageById(pageId);
  if (!page) {
    throw Object.assign(new Error("Page not found"), {
      code: "SCROLL_PAGE_NOT_FOUND",
      status: 404,
    });
  }

  // Verify ownership via chapter → scroll chain
  const chapter = scrollRepo.findChapterById(page.chapterId);
  if (!chapter) {
    throw Object.assign(new Error("Chapter not found"), {
      code: "SCROLL_CHAPTER_NOT_FOUND",
      status: 404,
    });
  }
  const scroll = scrollRepo.findScrollById(chapter.scrollId);
  if (!scroll || scroll.userId !== userId) {
    throw Object.assign(new Error("Not authorized"), { code: "AUTH_INVALID", status: 403 });
  }

  scrollRepo.recordPageReaction(pageId, reaction, feedback, emotion);
}

/**
 * Returns the user's chapters with main/sub hierarchy and pageCount per chapter.
 * Sub-chapters are nested under their parent main chapter.
 */
export function listChapters(
  userId: string,
  type?: ScrollChapter["chapterType"]
): {
  chapters: Array<
    ScrollChapter & {
      pageCount: number;
      subChapters?: Array<ScrollChapter & { pageCount: number }>;
    }
  >;
} {
  const flat = scrollRepo.listChaptersByUser(userId, type);

  // If filtering by a specific type, return flat list — caller knows what it asked for.
  if (type) return { chapters: flat };

  const subsByParent = new Map<string, Array<ScrollChapter & { pageCount: number }>>();
  for (const c of flat) {
    if (c.parentChapterId) {
      const list = subsByParent.get(c.parentChapterId) ?? [];
      list.push(c);
      subsByParent.set(c.parentChapterId, list);
    }
  }

  const chapters = flat
    .filter((c) => !c.parentChapterId)
    .map((c) => ({ ...c, subChapters: subsByParent.get(c.id) }));

  return { chapters };
}

/** Returns a single page; verifies ownership and marks readAt. */
export function getPage(pageId: string, userId: string): ScrollPage {
  const page = scrollRepo.findPageById(pageId);
  if (!page) {
    throw Object.assign(new Error("Page not found"), {
      code: "SCROLL_PAGE_NOT_FOUND",
      status: 404,
    });
  }
  const chapter = scrollRepo.findChapterById(page.chapterId);
  if (!chapter) {
    throw Object.assign(new Error("Chapter not found"), {
      code: "SCROLL_CHAPTER_NOT_FOUND",
      status: 404,
    });
  }
  const scroll = scrollRepo.findScrollById(chapter.scrollId);
  if (!scroll || scroll.userId !== userId) {
    throw Object.assign(new Error("Not authorized"), { code: "AUTH_INVALID", status: 403 });
  }

  scrollRepo.markPageRead(pageId);
  return scrollRepo.findPageById(pageId) ?? page;
}

/** Lists pages for the user with cursor pagination + filters (S-SD-5 voluntary browsing). */
export function listPages(
  userId: string,
  opts: {
    sort?: "latest" | "theme";
    theme?: string;
    keyword?: string;
    cursor?: string;
    limit?: number;
  }
) {
  return scrollRepo.listPagesByUser(userId, opts);
}
