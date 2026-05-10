// apps/server/services/user-service.ts — user profile & onboarding business logic
import type { User } from "@wrtn/shared";
import type { BasicInfoRequest } from "@wrtn/shared";
import * as userRepo from "../repositories/user-repo";

const ONBOARDING_ORDER: User["onboardingStep"][] = [
  "partner_select",
  "intimacy",
  "basic_info",
  "mirror",
  "completed",
];

/** Returns the current user profile. Throws if not found. */
export function getMe(userId: string): User {
  const user = userRepo.findById(userId);
  if (!user)
    throw Object.assign(new Error("User not found"), { code: "AUTH_INVALID", status: 401 });
  return user;
}

/** Updates basic profile info. Does NOT trigger fortune pre-generate (caller handles that). */
export async function saveBasicInfo(userId: string, input: BasicInfoRequest): Promise<User> {
  const existing = userRepo.findById(userId);
  if (!existing)
    throw Object.assign(new Error("User not found"), { code: "AUTH_INVALID", status: 401 });

  userRepo.update(userId, {
    name: input.name ?? existing.name,
    birthDate: input.birthDate ?? existing.birthDate,
    birthCalendarType: input.birthCalendarType ?? existing.birthCalendarType,
    birthTime: input.birthTimeUnknown ? null : (input.birthTime ?? existing.birthTime),
    birthTimeUnknown: input.birthTimeUnknown ?? existing.birthTimeUnknown,
    gender: input.gender ?? existing.gender,
  });

  // S-FC step 4: 기본 정보 저장 직후 → mirror 단계로 진행
  // (idempotent: 이미 mirror 이상이면 no-op)
  return advanceOnboardingStep(userId, "mirror");
}

/** Advances the onboarding step monotonically. Backward / equal targets are no-ops; forward
 *  jumps along ONBOARDING_ORDER are accepted as-is. The action that triggers each call site
 *  (basic-info save, scroll cycle done, partner select) is itself the gate for the prior steps —
 *  enforcing strict adjacency here only locks out users whose state drifted (e.g. partner already
 *  selected in a prior session but `onboardingStep` never advanced). */
export function advanceOnboardingStep(userId: string, nextStep: User["onboardingStep"]): User {
  const user = userRepo.findById(userId);
  if (!user)
    throw Object.assign(new Error("User not found"), { code: "AUTH_INVALID", status: 401 });

  const currentIdx = ONBOARDING_ORDER.indexOf(user.onboardingStep);
  const nextIdx = ONBOARDING_ORDER.indexOf(nextStep);

  if (nextIdx <= currentIdx) return user;

  const onboardingCompleted = nextStep === "completed";
  return userRepo.update(userId, { onboardingStep: nextStep, onboardingCompleted });
}

/** Marks the user as having been past the mirror onboarding step (P006).
 *  Drives S-FC §이탈·재개: 거울 4영역 이탈 후 재진입 시 메인 안착 분기. Idempotent. */
export function markMirrorOnboardingVisited(userId: string): User {
  const user = userRepo.findById(userId);
  if (!user)
    throw Object.assign(new Error("User not found"), { code: "AUTH_INVALID", status: 401 });
  if (user.mirrorOnboardingVisited) return user;
  return userRepo.update(userId, { mirrorOnboardingVisited: true });
}

/** Marks onboarding as completed (S-FC step 7, P009). Idempotent.
 *  Final, defensive checkpoint — earlier steps may have failed to advance the persisted
 *  `onboardingStep` due to the 409 path in `selectPartner` or to a backgrounded API; calling
 *  this from GuidePage guarantees the user lands at /today instead of bouncing back to the
 *  start when the auth guard reads stale step data. */
export function completeOnboarding(userId: string): User {
  return advanceOnboardingStep(userId, "completed");
}
