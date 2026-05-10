import type { ErrorCode, Mirror, MirrorTag } from "@wrtn/shared";
// apps/server/routes/mirror.ts — GET /mirror, POST /mirror/tags, DELETE /mirror/tags/:id, POST /mirror/tags/:id/confirm
import type { BunRequest } from "bun";
import { z } from "zod";
import { verifyAuth } from "../middleware/auth";
import { apiError, apiSuccess } from "../middleware/error";
import * as mirrorService from "../services/mirror-service";

const AddTagRequestSchema = z.object({
  area: z.enum(["important_people", "life_scene", "compass", "nowadays"]),
  content: z.string().min(1).max(200),
  sourceType: z
    .enum(["user_direct", "ai_suggestion", "value_clarification"])
    .default("user_direct"),
});

const UpdateMirrorBaseSchema = z.object({
  nickname: z.string().max(50).nullable().optional(),
  selfIntroduction: z.string().max(500).nullable().optional(),
});

function mirrorToResponse(mirror: Mirror & { tags: MirrorTag[] }) {
  return {
    id: mirror.id,
    nickname: mirror.nickname,
    selfIntroduction: mirror.selfIntroduction,
    clarityScore: mirror.clarityScore,
    tags: mirror.tags.map((t) => ({
      id: t.id,
      area: t.area,
      content: t.content,
      sourceType: t.sourceType,
      isActive: t.isActive,
      userConfirmed: t.userConfirmed,
      clarityDecayAt: t.clarityDecayAt,
      createdAt: t.createdAt,
      updatedAt: t.updatedAt,
    })),
    createdAt: mirror.createdAt,
    updatedAt: mirror.updatedAt,
  };
}

/** GET /api/v1/mirror — get user's mirror with all active tags */
export async function handleGetMirror(req: BunRequest): Promise<Response> {
  const { userId } = await verifyAuth(req);
  const mirror = mirrorService.getMirror(userId);
  return apiSuccess(mirrorToResponse(mirror));
}

/** POST /api/v1/mirror/tags — add a tag to the user's mirror */
export async function handleAddMirrorTag(req: BunRequest): Promise<Response> {
  const { userId } = await verifyAuth(req);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError("INVALID_INPUT", "Invalid JSON body");
  }

  const parsed = AddTagRequestSchema.safeParse(body);
  if (!parsed.success)
    return apiError("INVALID_INPUT", parsed.error.issues[0]?.message ?? "Validation failed");

  try {
    const tag = mirrorService.addTag(
      userId,
      parsed.data.area,
      parsed.data.content,
      parsed.data.sourceType
    );
    return apiSuccess({ tag }, 201);
  } catch (err) {
    const e = err as { code?: ErrorCode; status?: number; message?: string };
    return apiError(e.code ?? "INTERNAL_ERROR", e.message ?? "Failed", e.status ?? 500);
  }
}

/** PATCH /api/v1/mirror — update mirror base info (nickname, selfIntroduction) */
export async function handleUpdateMirrorBase(req: BunRequest): Promise<Response> {
  const { userId } = await verifyAuth(req);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError("INVALID_INPUT", "Invalid JSON body");
  }

  const parsed = UpdateMirrorBaseSchema.safeParse(body);
  if (!parsed.success)
    return apiError("INVALID_INPUT", parsed.error.issues[0]?.message ?? "Validation failed");

  try {
    mirrorService.updateMirrorBase(userId, {
      nickname: parsed.data.nickname,
      selfIntroduction: parsed.data.selfIntroduction,
    });
    const mirror = mirrorService.getMirror(userId);
    return apiSuccess(mirrorToResponse(mirror));
  } catch (err) {
    const e = err as { code?: ErrorCode; status?: number; message?: string };
    return apiError(e.code ?? "INTERNAL_ERROR", e.message ?? "Failed", e.status ?? 500);
  }
}

/** DELETE /api/v1/mirror/tags/:id — remove a tag from the mirror */
export async function handleRemoveMirrorTag(
  req: BunRequest<"/api/v1/mirror/tags/:id">
): Promise<Response> {
  const { userId } = await verifyAuth(req);
  const tagId = req.params.id;

  try {
    mirrorService.removeTag(tagId, userId);
    return apiSuccess(null);
  } catch (err) {
    const e = err as { code?: ErrorCode; status?: number; message?: string };
    return apiError(e.code ?? "INTERNAL_ERROR", e.message ?? "Failed", e.status ?? 500);
  }
}

/** POST /api/v1/mirror/tags/:id/confirm — user confirms an AI-suggested tag */
export async function handleConfirmMirrorTag(
  req: BunRequest<"/api/v1/mirror/tags/:id/confirm">
): Promise<Response> {
  const { userId } = await verifyAuth(req);
  const tagId = req.params.id;

  try {
    const tag = mirrorService.confirmTag(tagId, userId);
    return apiSuccess({ tag });
  } catch (err) {
    const e = err as { code?: ErrorCode; status?: number; message?: string };
    return apiError(e.code ?? "INTERNAL_ERROR", e.message ?? "Failed", e.status ?? 500);
  }
}

/** PUT /api/v1/mirror/tags — kept for compatibility, redirects to add-tag pattern */
export async function handleUpdateMirrorTags(req: BunRequest): Promise<Response> {
  return handleAddMirrorTag(req);
}
