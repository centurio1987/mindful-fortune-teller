import type { AIPartner, UserPartnerRelation } from "@wrtn/shared";
// apps/server/services/partner-service.ts — partner selection & intimacy business logic
import * as partnerRepo from "../repositories/partner-repo";
import * as userRepo from "../repositories/user-repo";
import { advanceOnboardingStep } from "./user-service";

/** Returns all 5 AI partners. */
export function getPartners(): AIPartner[] {
  partnerRepo.seedPartnersIfEmpty();
  return partnerRepo.findAll();
}

/** Returns a single partner by ID. */
export function getPartnerById(id: string): AIPartner {
  partnerRepo.seedPartnersIfEmpty();
  const partner = partnerRepo.findById(id);
  if (!partner)
    throw Object.assign(new Error("Partner not found"), { code: "PARTNER_NOT_FOUND", status: 404 });
  return partner;
}

/**
 * Selects a partner for the user. Can only be called once (MVP: no switching).
 * ADR: "AI는 먼저 반말을 시작하지 않는다" — initial tone is always formal.
 */
export function selectPartner(
  userId: string,
  partnerId: string,
  speechTonePreference: "formal" | "casual"
): UserPartnerRelation {
  partnerRepo.seedPartnersIfEmpty();

  const partner = partnerRepo.findById(partnerId);
  if (!partner)
    throw Object.assign(new Error("Partner not found"), { code: "PARTNER_NOT_FOUND", status: 404 });

  const existing = partnerRepo.findRelationByUserId(userId);
  if (existing) {
    throw Object.assign(new Error("Partner already selected"), {
      code: "PARTNER_ALREADY_SELECTED",
      status: 409,
    });
  }

  // AI never initiates informal speech — only formal is allowed initially
  // speechTonePreference records user's preference, currentSpeechTone starts formal
  const relation = partnerRepo.createRelation({
    id: crypto.randomUUID(),
    userId,
    partnerId,
    currentSpeechTone: "formal", // Always starts formal per design principle
  });

  // Persist partner preference on user
  userRepo.update(userId, {
    selectedPartnerId: partnerId,
    speechTonePreference,
  });

  // Single API resolves both P002 (card swipe) and P003 (intimacy) — advance both steps.
  // S-FC §이탈·재개: server step is the source of truth for "다음 진입 시 어디부터 재개할지".
  advanceOnboardingStep(userId, "intimacy");
  advanceOnboardingStep(userId, "basic_info");

  return relation;
}

/** Returns the current user-partner relation. Returns null if none selected. */
export function getUserRelation(userId: string): UserPartnerRelation | null {
  return partnerRepo.findRelationByUserId(userId);
}

/**
 * Updates speech tone. "AI는 먼저 반말을 시작하지 않는다":
 * Casual mode requires userInitiated=true OR prior intimacy milestone.
 */
export function updateSpeechTone(
  userId: string,
  tone: "formal" | "casual",
  userInitiated: boolean
): void {
  if (tone === "casual" && !userInitiated) {
    // AI cannot initiate casual — only user-initiated tone changes allowed
    throw Object.assign(new Error("AI cannot initiate casual speech"), {
      code: "INVALID_INPUT",
      status: 400,
    });
  }
  partnerRepo.updateSpeechTone(userId, tone);
  userRepo.update(userId, { speechTonePreference: tone, speechToneUserInitiated: userInitiated });
}
