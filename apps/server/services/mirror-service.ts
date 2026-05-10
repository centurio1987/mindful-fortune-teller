// apps/server/services/mirror-service.ts — Mirror (self-image) business logic
import type { Mirror, MirrorTag } from "@wrtn/shared";
import * as mirrorRepo from "../repositories/mirror-repo";

/** Returns the user's mirror with all active tags. Creates mirror if first visit. */
export function getMirror(userId: string): Mirror & { tags: MirrorTag[] } {
  return mirrorRepo.findOrCreateByUser(userId);
}

/** Adds a new tag to the user's mirror from user input. */
export function addTag(
  userId: string,
  area: MirrorTag["area"],
  content: string,
  sourceType: MirrorTag["sourceType"] = "user_direct"
): MirrorTag {
  const mirror = mirrorRepo.findOrCreateByUser(userId);

  // "nowadays" area tags have a 30-day clarity decay
  const clarityDecayAt =
    area === "nowadays" ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() : null;

  const tag = mirrorRepo.createTag(mirror.id, area, content, sourceType, {
    userConfirmed: sourceType === "user_direct",
    clarityDecayAt,
  });

  // Recalculate clarity score
  recalclarityScore(mirror.id, mirror.tags.length + 1);

  return tag;
}

/** Removes a tag from the user's mirror (deactivates). */
export function removeTag(tagId: string, userId: string): void {
  const tag = mirrorRepo.findTagById(tagId);
  if (!tag) {
    throw Object.assign(new Error("Tag not found"), { code: "MIRROR_TAG_NOT_FOUND", status: 404 });
  }

  // Verify ownership via mirror
  const mirror = mirrorRepo.findByUserId(userId);
  if (!mirror || mirror.id !== tag.mirrorId) {
    throw Object.assign(new Error("Not authorized"), { code: "AUTH_INVALID", status: 403 });
  }

  mirrorRepo.deactivateTag(tagId);
  recalclarityScore(mirror.id, Math.max(0, mirror.tags.length - 1));
}

/** Confirms an AI-suggested tag. */
export function confirmTag(tagId: string, userId: string): MirrorTag {
  const tag = mirrorRepo.findTagById(tagId);
  if (!tag) {
    throw Object.assign(new Error("Tag not found"), { code: "MIRROR_TAG_NOT_FOUND", status: 404 });
  }

  const mirror = mirrorRepo.findByUserId(userId);
  if (!mirror || mirror.id !== tag.mirrorId) {
    throw Object.assign(new Error("Not authorized"), { code: "AUTH_INVALID", status: 403 });
  }

  mirrorRepo.confirmTag(tagId);
  const updated = mirrorRepo.findTagById(tagId);
  if (!updated) throw new Error("Tag not found after confirm");
  return updated;
}

/**
 * Processes an AI-suggested mirror tag from conversation response.
 * Creates tag as ai_suggestion with userConfirmed=false.
 */
export function processSuggestion(
  userId: string,
  suggestion: { area: MirrorTag["area"]; content: string; tagId?: string | null }
): void {
  const mirror = mirrorRepo.findOrCreateByUser(userId);

  const clarityDecayAt =
    suggestion.area === "nowadays"
      ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
      : null;

  mirrorRepo.createTag(mirror.id, suggestion.area, suggestion.content, "ai_suggestion", {
    userConfirmed: false,
    clarityDecayAt,
  });
}

/** Updates mirror base info (nickname, selfIntroduction). */
export function updateMirrorBase(
  userId: string,
  input: { nickname?: string | null; selfIntroduction?: string | null }
): void {
  const mirror = mirrorRepo.findOrCreateByUser(userId);
  mirrorRepo.updateMirrorBase(mirror.id, input);
}

/** Recalculates clarity score based on active tag count. Simple heuristic: min(activeCount / 10, 1.0) */
function recalclarityScore(mirrorId: string, activeTagCount: number): void {
  const score = Math.min(activeTagCount / 10, 1.0);
  mirrorRepo.updateClarityScore(mirrorId, score);
}
