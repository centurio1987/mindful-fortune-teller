/** 서비스 사용자 계정 + 기본 정보 */
export interface User {
  id: string;
  email: string;
  name: string | null;
  birthDate: string | null; // YYYY-MM-DD
  birthCalendarType: "solar" | "lunar";
  birthTime: string | null; // HH:mm
  birthTimeUnknown: boolean;
  gender: "male" | "female" | "other" | null;
  selectedPartnerId: string | null;
  onboardingCompleted: boolean;
  onboardingStep: "partner_select" | "intimacy" | "basic_info" | "mirror" | "completed";
  /** True once the user has been past P006 (mirror onboarding) — even via skip.
   *  See product-definition/scenario/first-contact/SCENARIO.md §이탈·재개 정책.
   *  Drives the "이탈 후 재진입 시 더 묻지 않고 메인 안착" branch. */
  mirrorOnboardingVisited: boolean;
  speechTonePreference: "formal" | "casual";
  speechToneUserInitiated: boolean;
  createdAt: string; // ISO8601
  updatedAt: string; // ISO8601
}

/** Refresh Token 저장 (SQLite, Redis 없음) */
export interface UserRefreshToken {
  id: string;
  userId: string;
  token: string;
  expiresAt: string; // ISO8601
  createdAt: string; // ISO8601
}
