import { BasicInfoRequestSchema, UserResponseSchema } from "@wrtn/shared";
import type { ErrorCode } from "@wrtn/shared";
// apps/server/routes/users.ts — GET/PATCH /users/me, POST /users/me/basic-info
import type { BunRequest } from "bun";
import { verifyAuth } from "../middleware/auth";
import { apiError, apiSuccess } from "../middleware/error";
import * as userService from "../services/user-service";

export async function handleGetMe(req: BunRequest): Promise<Response> {
  const { userId } = await verifyAuth(req);
  try {
    const user = userService.getMe(userId);
    const data = UserResponseSchema.parse({
      id: user.id,
      name: user.name,
      birthDate: user.birthDate,
      birthCalendarType: user.birthCalendarType,
      birthTime: user.birthTime,
      birthTimeUnknown: user.birthTimeUnknown,
      gender: user.gender,
      onboardingCompleted: user.onboardingCompleted,
      onboardingStep: user.onboardingStep,
      mirrorOnboardingVisited: user.mirrorOnboardingVisited,
      speechTonePreference: user.speechTonePreference,
      selectedPartner: null, // populated in Phase 2 B4
    });
    return apiSuccess(data);
  } catch (err) {
    const e = err as { code?: ErrorCode; status?: number; message?: string };
    return apiError(e.code ?? "INTERNAL_ERROR", e.message ?? "Failed", e.status ?? 500);
  }
}

export async function handlePatchMe(req: BunRequest): Promise<Response> {
  const { userId } = await verifyAuth(req);
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError("INVALID_INPUT", "Invalid JSON body");
  }

  const parsed = BasicInfoRequestSchema.safeParse(body);
  if (!parsed.success)
    return apiError("INVALID_INPUT", parsed.error.issues[0]?.message ?? "Validation failed");

  try {
    const user = await userService.saveBasicInfo(userId, parsed.data);
    return apiSuccess({ id: user.id, name: user.name, birthDate: user.birthDate });
  } catch (err) {
    const e = err as { code?: ErrorCode; status?: number; message?: string };
    return apiError(e.code ?? "INTERNAL_ERROR", e.message ?? "Update failed", e.status ?? 500);
  }
}

/**
 * POST /api/v1/users/me/onboarding/mirror-visited
 * Marks P006 (mirror onboarding) as visited — drives S-FC §이탈·재개:
 * 다음 진입 시 거울 4영역을 다시 묻지 않고 메인 화면으로 안착시키는 분기 트리거.
 */
export async function handleMarkMirrorVisited(req: BunRequest): Promise<Response> {
  const { userId } = await verifyAuth(req);
  try {
    const user = userService.markMirrorOnboardingVisited(userId);
    return apiSuccess({
      mirrorOnboardingVisited: user.mirrorOnboardingVisited,
      onboardingStep: user.onboardingStep,
    });
  } catch (err) {
    const e = err as { code?: ErrorCode; status?: number; message?: string };
    return apiError(e.code ?? "INTERNAL_ERROR", e.message ?? "Failed", e.status ?? 500);
  }
}

/**
 * POST /api/v1/users/me/onboarding/complete
 * S-FC step 7 (P009): GuidePage의 "시작하기" 탭 시 호출되는 최종 체크포인트.
 * 이전 단계들이 어떤 이유로 onboardingStep을 진행시키지 못했어도 여기서 확정으로 completed.
 */
export async function handleCompleteOnboarding(req: BunRequest): Promise<Response> {
  const { userId } = await verifyAuth(req);
  try {
    const user = userService.completeOnboarding(userId);
    return apiSuccess({
      onboardingStep: user.onboardingStep,
      onboardingCompleted: user.onboardingCompleted,
      mirrorOnboardingVisited: user.mirrorOnboardingVisited,
    });
  } catch (err) {
    const e = err as { code?: ErrorCode; status?: number; message?: string };
    return apiError(e.code ?? "INTERNAL_ERROR", e.message ?? "Failed", e.status ?? 500);
  }
}

export async function handlePostBasicInfo(req: BunRequest): Promise<Response> {
  const { userId } = await verifyAuth(req);
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError("INVALID_INPUT", "Invalid JSON body");
  }

  const parsed = BasicInfoRequestSchema.safeParse(body);
  if (!parsed.success)
    return apiError("INVALID_INPUT", parsed.error.issues[0]?.message ?? "Validation failed");

  try {
    const user = await userService.saveBasicInfo(userId, parsed.data);

    // Fire-and-forget: pre-generate fortune after basic info saved (data-flow.md §3).
    // Skip in test mode — the async task outlives the test's in-memory DB and
    // surfaces as "Database has closed" / FOREIGN KEY noise in the test log.
    if (process.env.NODE_ENV !== "test") {
      import("../services/fortune-service")
        .then(({ preGenerateFortune }) => {
          preGenerateFortune(userId).catch((err: Error) =>
            console.error("[fortune] pre-generate failed", err.message)
          );
        })
        .catch(() => {
          /* fortune-service may not be fully wired yet in Phase 1 */
        });
    }

    return apiSuccess({ id: user.id }, 200);
  } catch (err) {
    const e = err as { code?: ErrorCode; status?: number; message?: string };
    return apiError(e.code ?? "INTERNAL_ERROR", e.message ?? "Failed", e.status ?? 500);
  }
}
