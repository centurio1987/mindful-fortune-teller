import type { User } from "@wrtn/shared";
// api/user.api.ts — user endpoints
import { apiFetch } from "./client";

export async function getMe(token: string) {
  return apiFetch<User>("/users/me", { token });
}

export async function patchMe(token: string, data: Partial<User>) {
  return apiFetch<User>("/users/me", { method: "PATCH", body: JSON.stringify(data), token });
}

export async function postBasicInfo(token: string, data: unknown) {
  return apiFetch<{ ok: boolean }>("/users/me/basic-info", {
    method: "POST",
    body: JSON.stringify(data),
    token,
  });
}

/** S-FC §이탈·재개: 거울 4영역(P006)을 한 번 거쳤다고 서버에 마킹.
 *  다음 진입 시 거울을 다시 묻지 않고 메인으로 안착시키는 분기 트리거. */
export async function markMirrorOnboardingVisited(token: string) {
  return apiFetch<{ mirrorOnboardingVisited: boolean; onboardingStep: User["onboardingStep"] }>(
    "/users/me/onboarding/mirror-visited",
    { method: "POST", token }
  );
}

/** S-FC step 7 (P009): GuidePage의 "시작하기" 시 호출되는 온보딩 종료 마킹.
 *  이전 단계가 어떤 이유로 step 진행을 누락했어도 여기서 확정으로 completed가 된다. */
export async function completeOnboarding(token: string) {
  return apiFetch<{
    onboardingStep: User["onboardingStep"];
    onboardingCompleted: boolean;
    mirrorOnboardingVisited: boolean;
  }>("/users/me/onboarding/complete", { method: "POST", token });
}
