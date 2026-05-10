import { SelectPartnerRequestSchema, SpeechToneRequestSchema } from "@wrtn/shared";
import type { ErrorCode } from "@wrtn/shared";
// apps/server/routes/partners.ts — GET /partners, PUT /partners/select
import type { BunRequest } from "bun";
import { verifyAuth } from "../middleware/auth";
import { apiError, apiSuccess } from "../middleware/error";
import * as partnerService from "../services/partner-service";

export async function handleGetPartners(_req: BunRequest): Promise<Response> {
  const partners = partnerService.getPartners();
  return apiSuccess({ partners });
}

export async function handleGetCurrentPartner(req: BunRequest): Promise<Response> {
  const { userId } = await verifyAuth(req);
  const relation = partnerService.getUserRelation(userId);
  if (!relation) return apiError("PARTNER_NOT_FOUND", "파트너를 선택하지 않았어요", 404);
  const partner = partnerService.getPartnerById(relation.partnerId);
  return apiSuccess({
    partner,
    relation: { intimacyScore: relation.intimacyScore, speechTone: relation.currentSpeechTone },
  });
}

export async function handleSelectPartner(req: BunRequest): Promise<Response> {
  const { userId } = await verifyAuth(req);
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError("INVALID_INPUT", "Invalid JSON body");
  }

  // Body: { partnerId: string, speechTonePreference: "formal" | "casual" }
  const parsed = SelectPartnerRequestSchema.extend({
    partnerId: (await import("zod")).z.string().min(1),
  }).safeParse(body);

  if (!parsed.success)
    return apiError("INVALID_INPUT", parsed.error.issues[0]?.message ?? "Validation failed");

  try {
    const relation = partnerService.selectPartner(
      userId,
      parsed.data.partnerId,
      parsed.data.speechTonePreference
    );
    return apiSuccess(
      {
        partnerId: relation.partnerId,
        partnerName: partnerService.getPartnerById(relation.partnerId).name,
        speechTonePreference: parsed.data.speechTonePreference,
        relationCreatedAt: relation.firstContactAt,
      },
      201
    );
  } catch (err) {
    const e = err as { code?: ErrorCode; status?: number; message?: string };
    return apiError(e.code ?? "INTERNAL_ERROR", e.message ?? "Failed", e.status ?? 500);
  }
}

export async function handleUpdateSpeechTone(req: BunRequest): Promise<Response> {
  const { userId } = await verifyAuth(req);
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError("INVALID_INPUT", "Invalid JSON body");
  }

  const parsed = SpeechToneRequestSchema.safeParse(body);
  if (!parsed.success)
    return apiError("INVALID_INPUT", parsed.error.issues[0]?.message ?? "Validation failed");

  try {
    partnerService.updateSpeechTone(userId, parsed.data.speechTone, parsed.data.userInitiated);
    return apiSuccess(null);
  } catch (err) {
    const e = err as { code?: ErrorCode; status?: number; message?: string };
    return apiError(e.code ?? "INTERNAL_ERROR", e.message ?? "Failed", e.status ?? 500);
  }
}
