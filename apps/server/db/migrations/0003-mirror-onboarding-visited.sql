-- 0003-mirror-onboarding-visited.sql
-- Adds User.mirrorOnboardingVisited to support S-FC §이탈·재개 정책 (line 96):
-- 거울 4영역(P006)에서 이탈한 경우 → 다음 진입 시 더 묻지 않고 메인 화면으로 안착.
-- Distinguishes "user has been past the onboarding mirror prompt at least once"
-- from the broader onboardingStep state machine.

ALTER TABLE User ADD COLUMN mirrorOnboardingVisited INTEGER NOT NULL DEFAULT 0
  CHECK(mirrorOnboardingVisited IN (0, 1));
