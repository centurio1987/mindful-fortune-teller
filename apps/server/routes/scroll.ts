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
    scrollService.recordPageReaction(
      pageId,
      userId,
      parsed.data.reaction,
      parsed.data.feedback ?? null,
      parsed.data.emotion ?? null
    );
    return apiSuccess(null);
  } catch (err) {
    const e = err as { code?: ErrorCode; status?: number; message?: string };
    return apiError(e.code ?? "INTERNAL_ERROR", e.message ?? "Failed", e.status ?? 500);
  }
}
