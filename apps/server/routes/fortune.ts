import type { ErrorCode } from "@wrtn/shared";
// apps/server/routes/fortune.ts — GET /fortune/today, POST /fortune/today/view, GET /fortune/monthly, GET /fortune/yearly
import type { BunRequest } from "bun";
import { verifyAuth } from "../middleware/auth";
import { apiError, apiSuccess } from "../middleware/error";
import * as fortuneService from "../services/fortune-service";

export async function handleGetTodayFortune(req: BunRequest): Promise<Response> {
  const { userId } = await verifyAuth(req);
  try {
    const fortune = await fortuneService.getTodayFortune(userId);
    if (!fortune) return apiError("FORTUNE_NOT_FOUND", "No fortune generated yet", 404);
    return apiSuccess({
      id: fortune.id,
      headlineText: fortune.headlineText,
      fullContent: fortune.viewed ? fortune.fullContent : null,
      tarotCard: fortune.tarotCardId ? { id: fortune.tarotCardId } : null,
      actionFrame: {
        careful: fortune.viewed ? fortune.actionFrameCareful : null,
        focus: fortune.viewed ? fortune.actionFrameFocus : null,
        prevent: fortune.viewed ? fortune.actionFramePrevent : null,
      },
      viewed: fortune.viewed,
      generatedAt: fortune.generatedAt,
    });
  } catch (err) {
    const e = err as { code?: ErrorCode; status?: number; message?: string };
    return apiError(e.code ?? "INTERNAL_ERROR", e.message ?? "Failed", e.status ?? 500);
  }
}

export async function handleViewTodayFortune(req: BunRequest): Promise<Response> {
  const { userId } = await verifyAuth(req);
  try {
    const fortune = await fortuneService.viewTodayFortune(userId);
    return apiSuccess({
      id: fortune.id,
      fullContent: fortune.fullContent,
      actionFrame: {
        careful: fortune.actionFrameCareful,
        focus: fortune.actionFrameFocus,
        prevent: fortune.actionFramePrevent,
      },
      aiGreeting: "오늘의 흐름을 살펴보았어요.",
      viewedAt: fortune.viewedAt,
    });
  } catch (err) {
    const e = err as { code?: ErrorCode; status?: number; message?: string };
    return apiError(e.code ?? "FORTUNE_NOT_FOUND", e.message ?? "Failed", e.status ?? 404);
  }
}

export async function handleGetMonthlyFortune(req: BunRequest): Promise<Response> {
  const { userId } = await verifyAuth(req);
  try {
    const fortune = await fortuneService.getMonthlyFortune(userId);
    if (!fortune) return apiError("FORTUNE_NOT_FOUND", "No monthly fortune available", 404);
    return apiSuccess({
      id: fortune.id,
      period: fortune.period,
      headlineText: fortune.headlineText,
      fullContent: fortune.fullContent,
      actionFrame: {
        careful: fortune.actionFrameCareful,
        focus: fortune.actionFrameFocus,
        prevent: fortune.actionFramePrevent,
      },
    });
  } catch (err) {
    const e = err as { code?: ErrorCode; status?: number; message?: string };
    return apiError(e.code ?? "INTERNAL_ERROR", e.message ?? "Failed", e.status ?? 500);
  }
}

export async function handleGetYearlyFortune(req: BunRequest): Promise<Response> {
  const { userId } = await verifyAuth(req);
  try {
    const fortune = await fortuneService.getYearlyFortune(userId);
    if (!fortune) return apiError("FORTUNE_NOT_FOUND", "No yearly fortune available", 404);
    return apiSuccess({
      id: fortune.id,
      period: fortune.period,
      headlineText: fortune.headlineText,
      fullContent: fortune.fullContent,
      actionFrame: {
        careful: fortune.actionFrameCareful,
        focus: fortune.actionFrameFocus,
        prevent: fortune.actionFramePrevent,
      },
    });
  } catch (err) {
    const e = err as { code?: ErrorCode; status?: number; message?: string };
    return apiError(e.code ?? "INTERNAL_ERROR", e.message ?? "Failed", e.status ?? 500);
  }
}
