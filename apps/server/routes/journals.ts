import {
  CreateJournalRequestSchema,
  JournalListQuerySchema,
  UpdateJournalRequestSchema,
} from "@wrtn/shared";
import type { ErrorCode } from "@wrtn/shared";
import type { JournalToolType } from "@wrtn/shared";
// apps/server/routes/journals.ts — Journal CRUD + dynamic prompt endpoint
import type { BunRequest } from "bun";
import { verifyAuth } from "../middleware/auth";
import { apiError, apiSuccess } from "../middleware/error";
import * as journalRepo from "../repositories/journal-repo";
import * as journalService from "../services/journal-service";

function journalToResponse(j: Awaited<ReturnType<typeof journalRepo.findById>>) {
  if (!j) return null;
  return {
    id: j.id,
    toolType: j.toolType,
    content: j.content,
    emotionTags: j.emotionTags.map((t) => ({
      id: t.id,
      emotion: t.emotion,
      colorCode: t.colorCode,
      emoji: t.emoji,
      customWord: t.customWord,
      taggedAt: t.taggedAt,
    })),
    dynamicPromptUsed: j.dynamicPromptUsed,
    aiReferenceEnabled: j.aiReferenceEnabled,
    createdAt: j.createdAt,
    updatedAt: j.updatedAt,
  };
}

/** GET /api/v1/journals — list user journals with cursor pagination */
export async function handleGetJournals(req: BunRequest): Promise<Response> {
  const { userId } = await verifyAuth(req);
  const url = new URL(req.url);
  const queryParsed = JournalListQuerySchema.safeParse(Object.fromEntries(url.searchParams));

  const limit = queryParsed.success ? queryParsed.data.limit : 20;
  const cursor = queryParsed.success ? queryParsed.data.cursor : undefined;

  const journals = journalRepo.listByUser(userId, limit, cursor);
  const lastJournal = journals.length === limit ? journals[journals.length - 1] : null;
  const nextCursor = lastJournal ? `${lastJournal.createdAt},${lastJournal.id}` : null;

  return apiSuccess({
    journals: journals.map(journalToResponse),
    nextCursor,
  });
}

/** POST /api/v1/journals — create a new journal entry */
export async function handleCreateJournal(req: BunRequest): Promise<Response> {
  const { userId } = await verifyAuth(req);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError("INVALID_INPUT", "Invalid JSON body");
  }

  const parsed = CreateJournalRequestSchema.safeParse(body);
  if (!parsed.success)
    return apiError("INVALID_INPUT", parsed.error.issues[0]?.message ?? "Validation failed");

  try {
    const journal = await journalService.createJournal(userId, {
      userId,
      toolType: parsed.data.toolType,
      content: parsed.data.content,
      emotionTags: parsed.data.emotionTags,
      dynamicPromptUsed: parsed.data.dynamicPromptUsed ?? null,
      aiReferenceEnabled: parsed.data.aiReferenceEnabled,
    });
    return apiSuccess(journalToResponse(journal), 201);
  } catch (err) {
    const e = err as { code?: ErrorCode; status?: number; message?: string };
    return apiError(e.code ?? "INTERNAL_ERROR", e.message ?? "Failed", e.status ?? 500);
  }
}

/** GET /api/v1/journals/prompt — generate a dynamic journal writing prompt via Claude */
export async function handleGetJournalPrompt(req: BunRequest): Promise<Response> {
  const { userId } = await verifyAuth(req);
  const url = new URL(req.url);
  const toolType = (url.searchParams.get("toolType") ?? "journal") as JournalToolType;

  const validToolTypes = ["journal", "letter", "self_compassion", "value_clarification"];
  if (!validToolTypes.includes(toolType)) {
    return apiError("INVALID_INPUT", "Invalid toolType");
  }

  try {
    const result = await journalService.generateDynamicPrompt(userId, toolType);
    return apiSuccess(result);
  } catch (err) {
    const e = err as { code?: ErrorCode; status?: number; message?: string };
    return apiError(e.code ?? "INTERNAL_ERROR", e.message ?? "Failed", e.status ?? 500);
  }
}

/** GET /api/v1/journals/:id — get single journal */
export async function handleGetJournal(req: BunRequest<"/api/v1/journals/:id">): Promise<Response> {
  const { userId } = await verifyAuth(req);
  const journalId = req.params.id;

  try {
    const journal = journalService.getJournalById(journalId, userId);
    return apiSuccess(journalToResponse(journal));
  } catch (err) {
    const e = err as { code?: ErrorCode; status?: number; message?: string };
    return apiError(e.code ?? "INTERNAL_ERROR", e.message ?? "Failed", e.status ?? 500);
  }
}

/** PATCH /api/v1/journals/:id — update journal content/tags/aiReferenceEnabled */
export async function handleUpdateJournal(
  req: BunRequest<"/api/v1/journals/:id">
): Promise<Response> {
  const { userId } = await verifyAuth(req);
  const journalId = req.params.id;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError("INVALID_INPUT", "Invalid JSON body");
  }

  const parsed = UpdateJournalRequestSchema.safeParse(body);
  if (!parsed.success)
    return apiError("INVALID_INPUT", parsed.error.issues[0]?.message ?? "Validation failed");

  try {
    const journal = await journalService.updateJournal(journalId, userId, {
      content: parsed.data.content,
      emotionTags: parsed.data.emotionTags,
      aiReferenceEnabled: parsed.data.aiReferenceEnabled,
    });
    return apiSuccess(journalToResponse(journal));
  } catch (err) {
    const e = err as { code?: ErrorCode; status?: number; message?: string };
    return apiError(e.code ?? "INTERNAL_ERROR", e.message ?? "Failed", e.status ?? 500);
  }
}

/** DELETE /api/v1/journals/:id */
export async function handleDeleteJournal(
  req: BunRequest<"/api/v1/journals/:id">
): Promise<Response> {
  const { userId } = await verifyAuth(req);
  const journalId = req.params.id;

  try {
    await journalService.deleteJournal(journalId, userId);
    return apiSuccess(null);
  } catch (err) {
    const e = err as { code?: ErrorCode; status?: number; message?: string };
    return apiError(e.code ?? "INTERNAL_ERROR", e.message ?? "Failed", e.status ?? 500);
  }
}

/** GET /api/v1/journals/tree — get the user's keyword tree */
export async function handleGetJournalTree(req: BunRequest): Promise<Response> {
  const { userId } = await verifyAuth(req);
  const tree = journalRepo.getTree(userId);
  return apiSuccess(tree);
}

/** GET /api/v1/journals/tree/nodes/:nodeId — journals related to a keyword node */
export async function handleGetJournalsByTreeNode(
  req: BunRequest<"/api/v1/journals/tree/nodes/:nodeId">
): Promise<Response> {
  const { userId } = await verifyAuth(req);
  const nodeId = req.params.nodeId;

  try {
    const result = journalService.getJournalsForTreeNode(nodeId, userId);
    return apiSuccess(result);
  } catch (err) {
    const e = err as { code?: ErrorCode; status?: number; message?: string };
    return apiError(e.code ?? "INTERNAL_ERROR", e.message ?? "Failed", e.status ?? 500);
  }
}
