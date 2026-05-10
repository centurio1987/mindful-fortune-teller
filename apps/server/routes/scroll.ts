import { PageReactionRequestSchema, TriggerScrollRequestSchema } from "@wrtn/shared";
import type { ErrorCode } from "@wrtn/shared";
// apps/server/routes/scroll.ts — GET /scroll, GET /scroll/chapters/:id, POST /scroll/trigger, POST /scroll/pages/:id/reaction
import type { BunRequest } from "bun";
import { verifyAuth } from "../middleware/auth";
import { apiError, apiSuccess } from "../middleware/error";
import * as scrollService from "../services/scroll-service";

/** GET /api/v1/scroll — get user's scroll with chapter list */
export async function handleGetScroll(req: BunRequest): Promise<Response> {
  const { userId } = await verifyAuth(req);
  const scroll = scrollService.getScroll(userId);
  return apiSuccess(scroll);
}

/** POST /api/v1/scroll/init — initialize scroll + generate prologue (S-SD-1, onboarding) */
export async function handleInitScroll(req: BunRequest): Promise<Response> {
  const { userId } = await verifyAuth(req);
  try {
    const page = await scrollService.initScrollWithPrologue(userId);
    return apiSuccess({ page }, 201);
  } catch (err) {
    const e = err as { code?: ErrorCode; status?: number; message?: string };
    return apiError(e.code ?? "INTERNAL_ERROR", e.message ?? "Failed", e.status ?? 500);
  }
}

/** GET /api/v1/scroll/chapters — list chapters with main/sub hierarchy */
export async function handleGetScrollChapters(req: BunRequest): Promise<Response> {
  const { userId } = await verifyAuth(req);
  const url = new URL(req.url);
  const typeRaw = url.searchParams.get("type");
  const type =
    typeRaw === "prologue" || typeRaw === "main" || typeRaw === "sub" ? typeRaw : undefined;

  const result = scrollService.listChapters(userId, type);
  return apiSuccess(result);
}

/** GET /api/v1/scroll/chapters/:id — get a single chapter with its pages */
export async function handleGetScrollChapter(
  req: BunRequest<"/api/v1/scroll/chapters/:id">
): Promise<Response> {
  const { userId } = await verifyAuth(req);
  const chapterId = req.params.id;

  try {
    const chapter = scrollService.getChapter(chapterId, userId);
    return apiSuccess({ chapter });
  } catch (err) {
    const e = err as { code?: ErrorCode; status?: number; message?: string };
    return apiError(e.code ?? "INTERNAL_ERROR", e.message ?? "Failed", e.status ?? 500);
  }
}

/** GET /api/v1/scroll/pages — paginated page list with sort/theme/keyword filters */
export async function handleGetScrollPages(req: BunRequest): Promise<Response> {
  const { userId } = await verifyAuth(req);
  const url = new URL(req.url);
  const sortRaw = url.searchParams.get("sort");
  const limitRaw = url.searchParams.get("limit");
  const limit = limitRaw ? Math.max(1, Math.min(100, Number.parseInt(limitRaw, 10) || 20)) : 20;

  const result = scrollService.listPages(userId, {
    sort: sortRaw === "theme" ? "theme" : "latest",
    theme: url.searchParams.get("theme") ?? undefined,
    keyword: url.searchParams.get("keyword") ?? undefined,
    cursor: url.searchParams.get("cursor") ?? undefined,
    limit,
  });
  return apiSuccess(result);
}

/** GET /api/v1/scroll/pages/:pageId — single page detail (marks readAt) + chapter title */
export async function handleGetScrollPage(
  req: BunRequest<"/api/v1/scroll/pages/:pageId">
): Promise<Response> {
  const { userId } = await verifyAuth(req);
  const pageId = req.params.pageId;

  try {
    const page = scrollService.getPage(pageId, userId);
    const chapter = scrollService.getChapter(page.chapterId, userId);
    return apiSuccess({ page, chapterTitle: chapter.title });
  } catch (err) {
    const e = err as { code?: ErrorCode; status?: number; message?: string };
    return apiError(e.code ?? "INTERNAL_ERROR", e.message ?? "Failed", e.status ?? 500);
  }
}

/** POST /api/v1/scroll/trigger — trigger generation of a new scroll page from conversation context */
export async function handleTriggerScroll(req: BunRequest): Promise<Response> {
  const { userId } = await verifyAuth(req);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError("INVALID_INPUT", "Invalid JSON body");
  }

  const parsed = TriggerScrollRequestSchema.safeParse(body);
  if (!parsed.success)
    return apiError("INVALID_INPUT", parsed.error.issues[0]?.message ?? "Validation failed");

  try {
    const page = await scrollService.triggerNewPage(
      userId,
      parsed.data.sourceConversationId,
      parsed.data.suggestedEventName
    );
    return apiSuccess({ page }, 202);
  } catch (err) {
    const e = err as { code?: ErrorCode; status?: number; message?: string };
    return apiError(e.code ?? "INTERNAL_ERROR", e.message ?? "Failed", e.status ?? 500);
  }
}

/** POST /api/v1/scroll/pages/:id/reaction — user reacts to a scroll page */
export async function handlePageReaction(
  req: BunRequest<"/api/v1/scroll/pages/:id/reaction">
): Promise<Response> {
  const { userId } = await verifyAuth(req);
  const pageId = req.params.id;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError("INVALID_INPUT", "Invalid JSON body");
  }

  const parsed = PageReactionRequestSchema.safeParse(body);
  if (!parsed.success)
    return apiError("INVALID_INPUT", parsed.error.issues[0]?.message ?? "Validation failed");

  try {
    // Preserve undefined → "leave field untouched" semantics (P027 emotion-only save).
    scrollService.recordPageReaction(
      pageId,
      userId,
      parsed.data.reaction,
      parsed.data.feedback,
      parsed.data.emotion
    );
    return apiSuccess(null);
  } catch (err) {
    const e = err as { code?: ErrorCode; status?: number; message?: string };
    return apiError(e.code ?? "INTERNAL_ERROR", e.message ?? "Failed", e.status ?? 500);
  }
}
