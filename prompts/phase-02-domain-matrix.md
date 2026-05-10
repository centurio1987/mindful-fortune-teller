# Phase 2 — 도메인 인스턴스 매트릭스

> `phase-02-backend-domain.md` 템플릿의 `{{...}}` 자리를 채울 도메인별 데이터.
> 9개 도메인 = 9개 서브에이전트 (병렬 실행).

---

## B1 — auth

- `{{DOMAIN_ID}}`: B1
- `{{DOMAIN_NAME}}`: auth (인증)
- `{{DOMAIN_SPECIFIC_DOCS}}`:
  - product-definition/scenario/first-contact/SCENARIO.md (S-FC, 회원가입·로그인 흐름)
- `{{DOMAIN_SPECIFIC_SCENARIOS}}`:
  - S-FC의 1·2·3 흐름 단계 (카드 선택, 친밀도, 첫 인사) — 인증과 직접 관련은 약하지만 온보딩 전체 진입 컨텍스트
  - design/api-spec.md의 인증 절 전부
- `{{FILES_TO_CREATE}}`:
  - apps/server/routes/auth.ts (POST /auth/register, /auth/login, /auth/refresh, /auth/logout)
  - apps/server/services/auth-service.ts (Phase 1 throw 대체)
  - apps/server/repositories/refresh-token-repo.ts (Phase 1 throw 대체 또는 신규)
  - apps/server/repositories/user-repo.ts (인증 부분만 — findByEmail, createUser 등)
  - 위 파일들의 *.test.ts
- `{{SERVICE_FILE}}`: auth-service.ts
- `{{REPO_FILES}}`: refresh-token-repo.ts, user-repo.ts (auth 관련 함수만)
- `{{ROUTE_FILE}}`: auth.ts
- `{{PROMPT_FILES}}`: 없음
- `{{MEMORY_FN_LIST}}`: 없음
- `{{DOMAIN_SPECIFIC_DOD}}`:
  - JWT Access Token 15분, Refresh Token 30일 (architecture.md §5)
  - 비밀번호 해싱 (bcrypt 또는 argon2)
  - Refresh Token 무효화는 row 삭제로 (Redis 없음)
  - 만료/위조/없음 토큰 모두 401 + 적절한 에러 코드

---

## B2 — users

- `{{DOMAIN_ID}}`: B2
- `{{DOMAIN_NAME}}`: users (사용자 프로필·기본정보)
- `{{DOMAIN_SPECIFIC_DOCS}}`:
  - product-definition/models/basic-information.md
  - product-definition/scenario/first-contact/SCENARIO.md (S-FC, 4번 흐름 — 기본 정보 수집)
- `{{DOMAIN_SPECIFIC_SCENARIOS}}`:
  - S-FC.4 (기본 정보 수집): 생년월일·성별·태어난 시간·이름. 양력/음력 구분.
  - S-FC.5 (첫 사주/타로 도출 트리거): 기본 정보 저장 직후 fortune.preGenerate 호출
- `{{FILES_TO_CREATE}}`:
  - apps/server/routes/users.ts (GET /users/me, PUT /users/me/basic-info, PUT /users/me/onboarding-step)
  - apps/server/services/user-service.ts (Phase 1 throw 대체)
  - apps/server/repositories/user-repo.ts의 비-인증 부분 (basic info 저장, onboarding step 갱신)
  - 위 파일들의 *.test.ts
- `{{SERVICE_FILE}}`: user-service.ts
- `{{REPO_FILES}}`: user-repo.ts (basic info / onboarding step 함수)
- `{{ROUTE_FILE}}`: users.ts
- `{{PROMPT_FILES}}`: 없음
- `{{MEMORY_FN_LIST}}`: appendUserMemory (온보딩 진행 메모리)
- `{{DOMAIN_SPECIFIC_DOD}}`:
  - 기본 정보 저장 직후 fortune-service.preGenerateFortune 호출 (data-flow.md §3)
  - 양력/음력 플래그 명시적 저장
  - "태어난 시간 모름" 허용 (시간 nullable)
  - onboarding step 상태 머신: services 레이어에서 허용되지 않은 전이 차단

---

## B3 — fortune

- `{{DOMAIN_ID}}`: B3
- `{{DOMAIN_NAME}}`: fortune (운세 — 일/월/연)
- `{{DOMAIN_SPECIFIC_DOCS}}`:
  - product-definition/scenario/daily-fortune/SCENARIO.md (S-DF-1~3)
  - product-definition/models/basic-information.md
  - packages/manse/README.md (만세력 엔진 사용법)
  - .claude/rules/architecture.md §8 (만세력 연동)
- `{{DOMAIN_SPECIFIC_SCENARIOS}}`:
  - S-DF-1: 오늘의 운세 발급/열람
  - S-DF-2: 운세 기반 대화 (B5 conversation에서 호출)
  - S-DF-3: 월·연 운세 열람
- `{{FILES_TO_CREATE}}`:
  - apps/server/routes/fortune.ts (GET /fortune/today, /fortune/monthly, /fortune/yearly, POST /fortune/today/view)
  - apps/server/services/fortune-service.ts (Phase 1 throw 대체, @wrtn/manse 직접 import)
  - apps/server/repositories/fortune-repo.ts (Phase 1 throw 대체)
  - apps/server/prompts/daily-fortune.ts
  - apps/server/db/seeds/fortune-cards.ts (또는 migration) — 22장 메이저 아르카나 정적 시드
  - 위 파일들의 *.test.ts
- `{{SERVICE_FILE}}`: fortune-service.ts
- `{{REPO_FILES}}`: fortune-repo.ts
- `{{ROUTE_FILE}}`: fortune.ts
- `{{PROMPT_FILES}}`: daily-fortune.ts
- `{{MEMORY_FN_LIST}}`: 없음
- `{{DOMAIN_SPECIFIC_DOD}}`:
  - Pre-generate 정책 구현: 기본정보 저장 직후 + 자정 이후 첫 요청 전 (data-flow.md §3, architecture.md §8)
  - GET /fortune/today가 Claude API를 동기 호출하지 않음 (이미 생성된 것 반환)
  - 야자시 정책 적용 (만세력 엔진 야자시 채택, 사용자에게 노출 X)
  - "조심·집중·예방" 행동 프레임이 daily-fortune 프롬프트 출력에 명시
  - 길흉 판정 회피, 흐름·방향성으로 서술

---

## B4 — partners

- `{{DOMAIN_ID}}`: B4
- `{{DOMAIN_NAME}}`: partners (AI 파트너 5인 + 친밀도)
- `{{DOMAIN_SPECIFIC_DOCS}}`:
  - product-definition/models/persona/ai-partner.md
  - product-definition/scenario/first-contact/SCENARIO.md (S-FC.1~3 — 파트너 선택, 친밀도)
- `{{DOMAIN_SPECIFIC_SCENARIOS}}`:
  - S-FC.1: 카드 스와이프로 5인 중 1인 선택
  - S-FC.2: 친밀도 질문 → 톤 결정 (존댓말/반말 전환)
  - S-FC.3: 첫 인사와 응답
- `{{FILES_TO_CREATE}}`:
  - apps/server/routes/partners.ts (GET /partners, POST /users/me/partner/select, PUT /users/me/partner/intimacy)
  - apps/server/services/partner-service.ts (Phase 1 throw 대체)
  - apps/server/repositories/partner-repo.ts (Phase 1 throw 대체)
  - apps/server/repositories/user-partner-relation-repo.ts (Phase 1 throw 대체 또는 신규)
  - apps/server/db/seeds/partners.ts (또는 migration) — 5인 정적 시드 (아라/루아/세나/오로/나이)
  - 위 파일들의 *.test.ts
- `{{SERVICE_FILE}}`: partner-service.ts
- `{{REPO_FILES}}`: partner-repo.ts, user-partner-relation-repo.ts
- `{{ROUTE_FILE}}`: partners.ts
- `{{PROMPT_FILES}}`: 없음
- `{{MEMORY_FN_LIST}}`: appendUserMemory (친밀도/말투 기록)
- `{{DOMAIN_SPECIFIC_DOD}}`:
  - 5인 정적 시드 (이름/일러스트/말투/카드 한 줄 설명) 포함
  - "AI는 먼저 반말을 시작하지 않는다" 제약이 partner-service의 톤 전환 규칙에 반영
  - 친밀도 변경 → user-partner-relation에 기록
  - MVP에서 파트너 교체 불가 (PUT /users/me/partner/select는 1회만 허용)

---

## B5 — conversations

- `{{DOMAIN_ID}}`: B5
- `{{DOMAIN_NAME}}`: conversations (소울메이트 대화 + Claude 호출)
- `{{DOMAIN_SPECIFIC_DOCS}}`:
  - product-definition/scenario/soul-mate/SCENARIO.md (S-SM-1~5)
  - product-definition/scenario/daily-fortune/SCENARIO.md S-DF-2 (운세 기반 대화)
  - product-definition/models/persona/ai-partner.md
  - .claude/rules/architecture.md §7 (AI 통합)
- `{{DOMAIN_SPECIFIC_SCENARIOS}}`:
  - S-SM-1: 일상 대화
  - S-SM-2: 고민 상담
  - S-SM-3: 감정 케어
  - S-SM-4: 유대 강화
  - S-SM-5: 안전선 (가로채기) — data-flow.md §2 alt 블록 우선 차단
  - S-DF-2: 운세 기반 대화 진입
- `{{FILES_TO_CREATE}}`:
  - apps/server/routes/conversations.ts (POST /conversations, /conversations/:id/messages, GET /conversations/:id)
  - apps/server/services/conversation-service.ts (Phase 1 throw 대체)
  - apps/server/repositories/conversation-repo.ts (Phase 1 throw 대체)
  - apps/server/prompts/conversation.ts
  - apps/server/prompts/mirror-suggestion.ts
  - 위 파일들의 *.test.ts
- `{{SERVICE_FILE}}`: conversation-service.ts
- `{{REPO_FILES}}`: conversation-repo.ts
- `{{ROUTE_FILE}}`: conversations.ts
- `{{PROMPT_FILES}}`: conversation.ts, mirror-suggestion.ts
- `{{MEMORY_FN_LIST}}`: appendConversationMemory
- `{{DOMAIN_SPECIFIC_DOD}}`:
  - 위기 신호 감지 시 ScrollPage/Mirror 자동 기록 금지 (data-flow.md §2 alt)
  - 안전선 사가 가장 먼저 분기 (sub-scenario 분기 전에 위기 신호 우선 체크)
  - Claude 응답 파서가 mirrorSuggestion·scrollSuggestion 포함 (architecture.md §7)
  - 사용자 PII (이름·생년월일 원본) 프롬프트 직접 삽입 금지

---

## B6 — journals

- `{{DOMAIN_ID}}`: B6
- `{{DOMAIN_NAME}}`: journals (저널 + 압축 정보 트리)
- `{{DOMAIN_SPECIFIC_DOCS}}`:
  - product-definition/scenario/journal-and-mirror/SCENARIO.md (S-JM-1~9)
  - product-definition/models/journal-and-mirror.md
- `{{DOMAIN_SPECIFIC_SCENARIOS}}`:
  - S-JM-2: 적절한 타이밍 알람
  - S-JM-3·4·5: 저널 작성 3가지 진입 (직접/AI권유/사용자 옮기기)
  - S-JM-6: AI 제안형 도구 (편지/자기자비/가치) — 저널의 한 형태로 저장
  - S-JM-9: 트리 기반 탐색
- `{{FILES_TO_CREATE}}`:
  - apps/server/routes/journals.ts (CRUD + GET /journals/prompt + GET /journals/tree)
  - apps/server/services/journal-service.ts (Phase 1 throw 대체)
  - apps/server/repositories/journal-repo.ts (Phase 1 throw 대체, tree node/edge 포함)
  - apps/server/prompts/journal-prompt.ts
  - 위 파일들의 *.test.ts
- `{{SERVICE_FILE}}`: journal-service.ts
- `{{REPO_FILES}}`: journal-repo.ts
- `{{ROUTE_FILE}}`: journals.ts
- `{{PROMPT_FILES}}`: journal-prompt.ts
- `{{MEMORY_FN_LIST}}`: appendJournalMemory
- `{{DOMAIN_SPECIFIC_DOD}}`:
  - "저널 안에서 AI 침묵" 원칙: GET /journals/:id 응답에 AI 추천/요약 필드 없음
  - 자동 저장 (변경 감지 기반): 클라이언트가 자주 PUT 가능, 서버 측 저장은 idempotent
  - 압축 정보 트리 갱신은 백그라운드 (응답 차단 X)
  - AI 제안형 도구 결과물은 Journal 한 형태로 저장 (별도 폴더 X)
  - 감정 팔레트는 6~8개로 한정 (정적 enum)

---

## B7 — mirror

- `{{DOMAIN_ID}}`: B7
- `{{DOMAIN_NAME}}`: mirror (자아상 5영역)
- `{{DOMAIN_SPECIFIC_DOCS}}`:
  - product-definition/scenario/journal-and-mirror/SCENARIO.md (S-JM-1, S-JM-7, S-JM-8)
  - product-definition/models/journal-and-mirror.md (4장 거울)
- `{{DOMAIN_SPECIFIC_SCENARIOS}}`:
  - S-JM-1: 온보딩 — 거울 5영역 첫 채움
  - S-JM-7: 거울 편집 — 사용자 직접
  - S-JM-8: 거울 채움 — AI 제안
- `{{FILES_TO_CREATE}}`:
  - apps/server/routes/mirror.ts (GET /mirror, POST /mirror/tags, PUT /mirror/tags/:id, DELETE /mirror/tags/:id)
  - apps/server/services/mirror-service.ts (Phase 1 throw 대체)
  - apps/server/repositories/mirror-repo.ts (Phase 1 throw 대체)
  - 위 파일들의 *.test.ts
- `{{SERVICE_FILE}}`: mirror-service.ts
- `{{REPO_FILES}}`: mirror-repo.ts
- `{{ROUTE_FILE}}`: mirror.ts
- `{{PROMPT_FILES}}`: 없음 (거울 채움 제안은 conversation에서 응답으로 받음)
- `{{MEMORY_FN_LIST}}`: appendMirrorMemory
- `{{DOMAIN_SPECIFIC_DOD}}`:
  - 5영역 enum 고정: 호칭, 소중한사람들, 인생의장면, 마음의나침반, 요즘
  - "요즘" 영역은 시간이 지나면 자동으로 흐려짐 (createdAt 기준 점진 소멸 — 서비스 레이어에서 weight 계산)
  - 거울 5영역 외 영역 추가 금지 (zod schema enum 강제)
  - 사용자 직접 편집과 AI 제안 추가 모두 동일 엔드포인트로 처리, source 필드로 구분

---

## B8 — scroll

- `{{DOMAIN_ID}}`: B8
- `{{DOMAIN_NAME}}`: scroll (운명의 서)
- `{{DOMAIN_SPECIFIC_DOCS}}`:
  - product-definition/scenario/scroll-of-destiny/SCENARIO.md (S-SD-1~5)
  - product-definition/models/scroll-of-destiny.md
- `{{DOMAIN_SPECIFIC_SCENARIOS}}`:
  - S-SD-1: 온보딩 직후 서두 챕터 (1회만)
  - S-SD-2: 새 페이지 작성 (대화 신호 누적 → AI 제안 + 사용자 확정)
  - S-SD-3: 소감·제안 사이클
  - S-SD-4: 변화 알림 (전역 토스트)
  - S-SD-5: 자발적 열람 (계층 탐색 + 검색)
- `{{FILES_TO_CREATE}}`:
  - apps/server/routes/scroll.ts (GET /scroll, /scroll/chapters, /scroll/chapters/:id, /scroll/chapters/:cid/pages/:pid, POST /scroll/pages, POST /scroll/pages/:id/reflection)
  - apps/server/services/scroll-service.ts (Phase 1 throw 대체)
  - apps/server/repositories/scroll-repo.ts (Phase 1 throw 대체)
  - apps/server/prompts/scroll-page.ts
  - 위 파일들의 *.test.ts
- `{{SERVICE_FILE}}`: scroll-service.ts
- `{{REPO_FILES}}`: scroll-repo.ts
- `{{ROUTE_FILE}}`: scroll.ts
- `{{PROMPT_FILES}}`: scroll-page.ts
- `{{MEMORY_FN_LIST}}`: appendScrollMemory
- `{{DOMAIN_SPECIFIC_DOD}}`:
  - "서두 챕터는 1회만 생성" 강제: scroll-service에서 이미 존재하면 409 반환
  - "본문은 AI 파트너의 톤앤매너, 사용자 본문 수정 불가" — PUT /scroll/pages/:id의 body 필드 거부
  - 흔적은 페이지 단위 (소감·감정 태그)만 허용
  - 위치 결정 규칙: 기존 메인 챕터의 기존 테마 → 서브 챕터 / 새 테마 → 새 서브 챕터 / 새 인생사건 → 새 메인 챕터
  - 잦은 페이지 추가 방지: 타이트한 임계치 (최근 N분 내 페이지 추가 시 새 페이지 거부)

---

## B9 — notifications

- `{{DOMAIN_ID}}`: B9
- `{{DOMAIN_NAME}}`: notifications (통합 알림)
- `{{DOMAIN_SPECIFIC_DOCS}}`:
  - product-definition/scenario/scroll-of-destiny/SCENARIO.md S-SD-4 (변화 알림)
  - product-definition/scenario/journal-and-mirror/SCENARIO.md S-JM-2 (저널 알람)
- `{{DOMAIN_SPECIFIC_SCENARIOS}}`:
  - S-SD-4: 운명의 서 변화 알림 (다른 도메인이 트리거)
  - S-JM-2: 적절한 타이밍 저널 알림 (시간대 가중치)
  - 월·연 운세 알림 (S-DF-3)
- `{{FILES_TO_CREATE}}`:
  - apps/server/routes/notifications.ts (GET /notifications, PUT /notifications/:id/read, PUT /notifications/settings)
  - apps/server/services/notification-service.ts (Phase 1 throw 대체)
  - apps/server/repositories/notification-repo.ts (Phase 1 throw 대체 또는 신규)
  - 위 파일들의 *.test.ts
- `{{SERVICE_FILE}}`: notification-service.ts
- `{{REPO_FILES}}`: notification-repo.ts
- `{{ROUTE_FILE}}`: notifications.ts
- `{{PROMPT_FILES}}`: 없음
- `{{MEMORY_FN_LIST}}`: 없음
- `{{DOMAIN_SPECIFIC_DOD}}`:
  - 알림 트리거는 다른 service가 호출 (예: scroll-service.createPage 후 notification-service.create)
  - 사용자 거부 학습: "이 시간엔 보내지 마" → 해당 시간대 negative weight, "앞으로 안 보내도 돼" → 트리거 OFF
  - 알림 스케줄링은 백그라운드 작업 (MVP에서는 in-process setTimeout 또는 cron 패턴)
  - 알림 종류 enum: scroll-change, journal-prompt, monthly-fortune, yearly-fortune
