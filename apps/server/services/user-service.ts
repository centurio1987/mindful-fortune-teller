// apps/server/services/user-service.ts — user profile & onboarding business logic
import type { User } from "@wrtn/shared";
import type { BasicInfoRequest } from "@wrtn/shared";
import * as userRepo from "../repositories/user-repo";

// Onboarding step state machine — valid forward transitions only
const ONBOARDING_TRANSITIONS: Record<User["onboardingStep"], User["onboardingStep"][]> = {
  partner_select: ["intimacy"],
  intimacy: ["basic_info"],
  basic_info: ["mirror"],
  mirror: ["completed"],
  completed: [],
};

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

  return userRepo.update(userId, {
    name: input.name ?? existing.name,
    birthDate: input.birthDate ?? existing.birthDate,
    birthCalendarType: input.birthCalendarType ?? existing.birthCalendarType,
    birthTime: input.birthTimeUnknown ? null : (input.birthTime ?? existing.birthTime),
    birthTimeUnknown: input.birthTimeUnknown ?? existing.birthTimeUnknown,
    gender: input.gender ?? existing.gender,
  });
}

/** Advances the onboarding step. Throws if the transition is not allowed. */
export function advanceOnboardingStep(userId: string, nextStep: User["onboardingStep"]): User {
  const user = userRepo.findById(userId);
  if (!user)
    throw Object.assign(new Error("User not found"), { code: "AUTH_INVALID", status: 401 });

  const allowed = ONBOARDING_TRANSITIONS[user.onboardingStep];
  if (!allowed.includes(nextStep) && nextStep !== "completed") {
    throw Object.assign(
      new Error(`Invalid onboarding transition: ${user.onboardingStep} → ${nextStep}`),
      { code: "INVALID_INPUT", status: 400 }
    );
  }

  const onboardingCompleted = nextStep === "completed";
  return userRepo.update(userId, { onboardingStep: nextStep, onboardingCompleted });
}
