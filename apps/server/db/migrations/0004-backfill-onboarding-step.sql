-- 0004-backfill-onboarding-step.sql
-- 이미 온보딩 스킵 조건을 통과한 계정들이 onboardingStep에서 뒤쳐져 있어
-- 다시 온보딩에 진입하는 회귀를 막기 위한 백필.
--
-- 원인: 초기 흐름에서 partner-service.selectPartner의 409(PARTNER_ALREADY_SELECTED)
--      예외 경로가 onboardingStep을 진행시키지 않은 채 UI만 다음 페이지로 넘기던 시기에
--      생성된 사용자, 또는 마이그레이션 0003 이전에 mirrorOnboardingVisited 플래그가
--      없던 시점에 거울 단계까지 진행한 사용자가 해당된다.
--
-- 정책 근거: S-FC §이탈·재개
--   line 96: 거울 4영역 통과 후 이탈 → 다음 진입 시 메인 안착
--   line 97: 운명의 서 서두 챕터 작성 후 이탈 → 메인 안착, 첫만남 종료
--
-- 적용 순서가 중요하다 — 가장 강한 신호(ScrollOfDestiny 존재)부터 단조 증가 방향으로 처리.

-- 1) 운명의 서가 이미 생성된 사용자는 첫만남 종료 상태.
UPDATE User
SET onboardingStep = 'completed', onboardingCompleted = 1
WHERE
  onboardingStep != 'completed'
  AND id IN (SELECT userId FROM ScrollOfDestiny);

-- 2) 거울 4영역 프롬프트를 한 번 거친 사용자는 적어도 mirror 단계.
UPDATE User
SET onboardingStep = 'mirror'
WHERE
  mirrorOnboardingVisited = 1
  AND onboardingStep IN ('partner_select', 'intimacy', 'basic_info');

-- 3) 파트너 관계가 있는데 step이 partner_select/intimacy에 멈춰 있는 경우는 partner-service의
--    409 예외 경로에서 step 진행이 누락된 케이스. selectPartner는 본래 한 번에 basic_info까지
--    점프시키므로 여기서도 동일하게 따라잡힌다.
UPDATE User
SET onboardingStep = 'basic_info'
WHERE
  onboardingStep IN ('partner_select', 'intimacy')
  AND id IN (SELECT userId FROM UserPartnerRelation);
