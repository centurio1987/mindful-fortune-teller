import type { ErrorCode } from "@wrtn/shared";
// apps/server/routes/memory.ts — GET /memory, DELETE /memory, DELETE /memory/:id
import type { BunRequest } from "bun";
import { verifyAuth } from "../middleware/auth";
import { apiError, apiSuccess } from "../middleware/error";
import * as memoryService from "../services/memory-service";

/** GET /api/v1/memory — list all user memories */
export async function handleGetMemory(req: BunRequest): Promise<Response> {
  const { userId } = await verifyAuth(req);
  const memories = memoryService.listMemories(userId);
  return apiSuccess({ memories });
}

/** DELETE /api/v1/memory/:id — delete a memory (with ownership check) */
export async function handleDeleteMemory(req: BunRequest<"/api/v1/memory/:id">): Promise<Response> {
  const { userId } = await verifyAuth(req);
  const memoryId = req.params.id;

  try {
    memoryService.deleteMemory(memoryId, userId);
    return apiSuccess(null);
  } catch (err) {
    const e = err as { code?: ErrorCode; status?: number; message?: string };
    return apiError(e.code ?? "INTERNAL_ERROR", e.message ?? "Failed", e.status ?? 500);
  }
}

/** DELETE /api/v1/memory — bulk delete every memory owned by the user. */
export async function handleDeleteAllMemory(req: BunRequest): Promise<Response> {
  const { userId } = await verifyAuth(req);
  const deletedCount = memoryService.deleteAllMemories(userId);
  return apiSuccess({ deleted: true, deletedCount });
}
