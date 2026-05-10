# ARCHITECTURE — 마음챙김 포춘텔러

> 확정일: 2026-05-09  
> 스택: Vue 3 · Bun · SQLite · Claude API · @wrtn/manse

---

## 1. 시스템 개요

20~30대 여성을 대상으로 포춘텔링 형식을 빌린 마음챙김 파트너 웹앱.  
단일 서버(Bun.serve)가 SSR + REST API를 동시에 처리하며, 외부 인프라 없이 로컬 SQLite만으로 운영한다.

---

## 2. 전체 구조

```
┌──────────────────────────────────────────────────────────┐
│  Browser                                                  │
│  Vue 3 SPA (클라이언트 하이드레이션)                      │
│  Pinia 상태관리 / Vue Router 라우팅                       │
└────────────────────────┬─────────────────────────────────┘
                         │  HTTP/JSON  (REST /api/v1/*)
                         │  SSR HTML   (GET /*)
                         ▼
┌──────────────────────────────────────────────────────────┐
│  apps/server  (Bun.serve — 단일 프로세스)                 │
│                                                           │
│  ┌─────────────┐   요청 검증 · 응답 직렬화               │
│  │   Routes    │   JWT 미들웨어                           │
│  ├─────────────┤                                          │
│  │  Services   │   비즈니스 규칙 · 트랜잭션 조립          │
│  ├─────────────┤                                          │
│  │  Repos      │   SQL 쿼리 · row → 도메인 변환          │
│  └──────┬──────┘                                          │
│         │                                                 │
│  ┌──────┴───────┐   ┌────────────┐   ┌────────────────┐  │
│  │  bun:sqlite  │   │ Claude API │   │ @wrtn/manse    │  │
│  │  (로컬 DB)   │   │ (AI 응답)  │   │ (만세력 엔진)  │  │
│  └──────────────┘   └────────────┘   └────────────────┘  │
└──────────────────────────────────────────────────────────┘
         │  import
         ▼
┌──────────────────────────────────────────────────────────┐
│  packages/shared   공유 타입 · zod 스키마 · 에러코드      │
└──────────────────────────────────────────────────────────┘
```

---

## 3. 디렉터리 구조

```
wrtn-assignment/
├── apps/
│   ├── web/                          # Vue 3 프론트엔드
│   │   └── src/
│   │       ├── pages/                # P001~P033 화면 단위
│   │       │   ├── OnboardingPage.vue
│   │       │   ├── TodayPage.vue     # 메인 홈 (P010)
│   │       │   ├── SoulmateChat.vue  # 소울메이트 대화 (P015)
│   │       │   ├── JournalPage.vue
│   │       │   ├── MirrorPage.vue
│   │       │   ├── ScrollPage.vue
│   │       │   └── ...
│   │       ├── components/           # 재사용 UI 컴포넌트
│   │       │   ├── FortuneCard.vue
│   │       │   ├── TarotCardFlip.vue
│   │       │   ├── EmotionPalette.vue
│   │       │   └── ...
│   │       ├── composables/          # useXxx — 상태 + 사이드이펙트
│   │       │   ├── useTodayFortune.ts
│   │       │   ├── useConversation.ts
│   │       │   ├── useJournal.ts
│   │       │   └── ...
│   │       ├── stores/               # Pinia 스토어 (프로젝트 시작부터)
│   │       │   ├── auth.ts
│   │       │   ├── user.ts
│   │       │   ├── partner.ts
│   │       │   └── ...
│   │       ├── api/                  # fetch 클라이언트 (얇은 래퍼)
│   │       │   ├── client.ts         # 베이스 fetch + 토큰 주입
│   │       │   ├── auth.api.ts
│   │       │   ├── fortune.api.ts
│   │       │   └── ...
│   │       ├── router/               # Vue Router 정의
│   │       │   └── index.ts
│   │       ├── copy/                 # 사용자 노출 카피 단일 출처
│   │       │   └── ko.ts
│   │       ├── styles/               # CSS 변수 디자인 토큰
│   │       │   └── tokens.css
│   │       ├── App.vue
│   │       └── client.ts             # 브라우저 하이드레이션 진입점
│   │
│   └── server/                       # Bun.serve 백엔드
│       ├── routes/                   # HTTP 진입점 (도메인별)
│       │   ├── auth.ts
│       │   ├── users.ts
│       │   ├── partners.ts
│       │   ├── conversations.ts
│       │   ├── journals.ts
│       │   ├── mirror.ts
│       │   ├── fortune.ts
│       │   ├── scroll.ts
│       │   ├── memory.ts
│       │   └── notifications.ts
│       ├── services/                 # 비즈니스 로직
│       │   ├── auth-service.ts
│       │   ├── conversation-service.ts
│       │   ├── fortune-service.ts    # manse 연동 핵심
│       │   ├── scroll-service.ts
│       │   ├── mirror-service.ts
│       │   ├── journal-service.ts
│       │   ├── memory-service.ts
│       │   └── notification-service.ts
│       ├── repositories/             # SQL + row → 도메인 변환
│       │   ├── user-repo.ts
│       │   ├── conversation-repo.ts
│       │   ├── fortune-repo.ts
│       │   ├── journal-repo.ts
│       │   ├── mirror-repo.ts
│       │   ├── scroll-repo.ts
│       │   └── memory-repo.ts
│       ├── prompts/                  # Claude 프롬프트 (템플릿+파서+타입)
│       │   ├── daily-fortune.ts
│       │   ├── conversation.ts
│       │   ├── scroll-page.ts
│       │   ├── mirror-suggestion.ts
│       │   └── journal-prompt.ts
│       ├── middleware/
│       │   ├── auth.ts               # JWT 검증
│       │   └── error.ts              # 공통 에러 핸들러
│       ├── db/
│       │   ├── schema.sql
│       │   ├── migrate.ts            # 마이그레이션 단일 진입점
│       │   └── migrations/
│       │       ├── 0001-initial.sql
│       │       └── ...
│       ├── ssr-app.ts                # createSSRApp 팩토리
│       └── main.ts                   # Bun.serve 진입점
│
├── packages/
│   ├── manse/                        # 만세력 사주 계산 엔진 (완성)
│   └── shared/                       # 공유 타입 · 스키마 · 에러코드
│       ├── types/
│       │   ├── user.ts
│       │   ├── fortune.ts
│       │   ├── conversation.ts
│       │   └── errors.ts             # 에러 코드 유니온
│       └── schemas/                  # zod 스키마 (요청/응답 검증)
│           ├── auth.schema.ts
│           ├── fortune.schema.ts
│           └── ...
│
├── product-definition/               # 기획 산출물 (참고, 수정 금지 X)
├── dist/                             # bun build 출력 (gitignore)
├── data/                             # SQLite DB 파일 (gitignore)
├── ARCHITECTURE.md
├── CLAUDE.md
├── CONVENTIONS.md
├── TASKS.md
└── package.json
```

---

## 4. 레이어 의존 규칙

```
[ Routes ]        HTTP 진입 · 요청 검증(zod) · 응답 직렬화 · JWT 확인
     │  호출
[ Services ]      비즈니스 규칙 · 도메인 로직 · 트랜잭션 조립
     │  호출
[ Repositories ]  SQL 쿼리 · row → 도메인 객체 변환
     │  사용
[ bun:sqlite ]    로컬 파일 DB

[ packages/shared ]  타입 · zod 스키마 · 에러코드 (모든 레이어가 import)
```

**방향**: 위 레이어만 아래를 호출한다. 역방향 import 금지.

**금지 사항**:
- Routes에서 직접 SQL 작성
- Services에서 `Response` / HTTP 상태코드 처리
- Repositories에서 비즈니스 규칙 결정
- 컴포넌트에서 `fetch` 직접 호출 (`api/` 클라이언트 경유 필수)
- 컴포넌트에서 `useXxxStore()` 직접 호출 (composable 경유 필수)

---

## 5. 인증 구조

```
POST /auth/login
  → auth-service: 이메일·비밀번호 검증
  → Access Token (JWT, 15분, 메모리)
  → Refresh Token (opaque, 30일, UserRefreshToken 테이블 — SQLite)

모든 /api/v1/* 요청
  → middleware/auth.ts: Authorization: Bearer <accessToken> 검증
  → req.userId 주입

POST /auth/refresh
  → UserRefreshToken 조회 → 만료 확인 → 신규 Access Token 발급
```

**Refresh Token 저장**: `UserRefreshToken` 테이블 (SQLite).  
Redis 없이 운영. 토큰 무효화는 해당 row 삭제.

---

## 6. SSR 구조

Bun.serve가 SSR과 API를 단일 프로세스에서 처리한다.

```
브라우저 첫 요청 (GET /*)
  → Bun.serve routes "/*"
  → ssr-app.ts: createSSRApp() — Vue 앱 + Pinia 인스턴스 생성
  → vue/server-renderer renderToString()
  → HTML 문자열 + window.__PINIA_STATE__ 인라인 → 응답

브라우저 수신 후
  → client.ts: createSSRApp() + pinia.state 복원 + app.mount("#app")
  → 하이드레이션 완료 → SPA 동작

이후 내비게이션
  → Vue Router (클라이언트 사이드) → /api/v1/* fetch
```

**빌드 플로우**:
```sh
# 1. 클라이언트 번들 생성
bun build apps/web/src/client.ts --outdir dist/assets --target browser

# 2. 서버 실행 (SSR + API)
bun --hot apps/server/main.ts
```

---

## 7. AI(Claude) 통합 구조

Claude API 호출은 5개 시나리오에서 발생하며, 모두 `apps/server/prompts/`에서 관리한다.

| 시나리오 | 프롬프트 파일 | 호출 주체 | 트리거 |
|----------|-------------|----------|--------|
| 소울메이트 대화 응답 | `conversation.ts` | conversation-service | 메시지 전송마다 |
| 오늘 운세 fullContent 생성 | `daily-fortune.ts` | fortune-service | 운세 pre-generate 시 |
| 두루마리 페이지 생성 | `scroll-page.ts` | scroll-service | 사용자 scroll/trigger 확정 시 |
| 거울 태그 제안 | `mirror-suggestion.ts` | conversation-service | 대화 중 단서 포착 시 (Claude 판단) |
| 저널 동적 프롬프트 | `journal-prompt.ts` | journal-service | GET /journals/prompt |

**프롬프트 파일 구조 (공통 패턴)**:
```ts
// prompts/daily-fortune.ts
export interface DailyFortuneInput { sajuData: SajuResult; partnerTone: string; }
export interface DailyFortuneOutput { headlineText: string; fullContent: string; actionFrame: ActionFrame; }
export function buildDailyFortunePrompt(input: DailyFortuneInput): string { ... }
export function parseDailyFortuneResponse(raw: string): DailyFortuneOutput { ... } // zod 검증 포함
```

**거울/두루마리 트리거 판단**:  
소울메이트 대화 응답 시 Claude가 `mirrorSuggestion`과 `scrollSuggestion`을 응답에 포함시킨다 (API 스펙 `POST /conversations/:id/messages` 응답 참조). 별도 감지 서비스 없이 Claude 응답 파싱으로 처리.

---

## 8. 만세력(manse) 연동

`fortune-service.ts`가 `@wrtn/manse`를 직접 import한다.

```
POST /api/v1/users/me/basic-info (기본 정보 저장)
  → fortune-service.preGenerateFortune()
      → @wrtn/manse getSajuPillars({ date, time, isLunar })
      → sajuData JSON 생성
      → FortuneCard 선택 (22장 중 오늘 날짜 기반 결정)
      → Claude API로 headlineText + fullContent + actionFrame 생성
      → DailyFortune 레코드 생성 (viewed = false)

GET /api/v1/fortune/today
  → DailyFortune 조회 (이미 생성됨) → 헤드라인만 반환

POST /api/v1/fortune/today/view
  → viewed = true → fullContent 반환
```

**Pre-generate 정책**: 기본 정보 저장 직후, 그리고 자정 이후 첫 요청 전 백그라운드에서 생성.  
Claude API 비용 절감과 UX(즉시 열람) 두 마리 토끼를 모두 잡는다.

---

## 9. 프론트엔드 상태 관리 (Pinia)

프로젝트 시작부터 Pinia를 사용한다.

| 스토어 | 관리 상태 |
|--------|----------|
| `auth` | accessToken · 로그인 여부 |
| `user` | 프로필 · 온보딩 단계 |
| `partner` | 선택된 AI 파트너 · 친밀도 |
| `fortune` | 오늘/월/연 운세 |
| `conversation` | 현재 대화 세션 · 메시지 목록 |
| `journal` | 일지 목록 · 키워드 트리 |
| `mirror` | 거울 5영역 태그 |
| `scroll` | 두루마리 챕터·페이지 |
| `notification` | 알림 목록 · 읽음 여부 |

`composables/`는 Pinia 스토어를 조합해 화면 단위 로직을 제공한다.  
컴포넌트는 composable을 통해서만 스토어에 접근한다 (직접 `useXxxStore()` 호출 지양).

---

## 10. 데이터베이스

**엔진**: `bun:sqlite` (로컬 파일, `data/mindful.db`)  
**마이그레이션**: `apps/server/db/migrations/NNNN-xxx.sql` → `migrate.ts`로 순차 적용

주요 테이블 (data-model.md 참조):

| 테이블 | 역할 |
|--------|------|
| User | 사용자 계정 · 기본정보 · 온보딩 단계 |
| UserRefreshToken | Refresh Token (SQLite 저장, Redis 불필요) |
| AIPartner | 5인 파트너 정적 데이터 |
| UserPartnerRelation | 친밀도 · 말투 · 대화 횟수 |
| UserMemory | AI 학습 맥락 메모리 (3타입 × 5카테고리) |
| Journal + JournalEmotionTag | 일지 · 감정 팔레트 |
| JournalTreeNode + JournalTreeEdge | 키워드 압축 트리 |
| Mirror + MirrorTag | 자아상 5영역 |
| Conversation + Message | 대화 세션 · 발화 단위 |
| DailyFortune | 일/월/연 운세 (sajuData JSON + AI fullContent) |
| FortuneCard | 타로 메이저 아르카나 22장 (정적) |
| ScrollOfDestiny + ScrollChapter + ScrollPage | 운명의 서 계층 |
| FortuneNotification | 통합 알림 |

---

## 11. 핵심 설계 결정 (ADR 요약)

| # | 결정 | 이유 |
|---|------|------|
| A | Vue 3 + Bun (Vite 미사용) | Bun 단일 런타임 통일. SFC는 bun-plugin-vue로 컴파일 |
| B | SSR (Bun.serve + renderToString) | 초기 로딩 성능 · 감성 경험 (첫 화면이 즉시 렌더) |
| C | 운세 Pre-generate | Claude API 응답 지연 숨기기. 기본정보 저장 직후 생성 |
| D | Claude가 거울/두루마리 트리거 판단 | 별도 감지 로직 불필요. 응답 스키마에 suggestion 포함 |
| E | Refresh Token을 SQLite에 저장 | 외부 Redis 없이 로컬 운영. 무효화는 row 삭제로 충분 |
| F | Pinia 초기부터 사용 | SSR 상태 직렬화(window.__PINIA_STATE__)가 필수여서 나중에 추가 불가 |

---

## 12. 보안 원칙

- 모든 비밀 값(ANTHROPIC_API_KEY, JWT_SECRET)은 `.env`에만. 코드·로그 출력 금지.
- 사용자 입력은 프론트(UX용) + 백엔드(zod, 실제 검증) 이중 검증.
- Claude 프롬프트에 사용자 PII(이름·생년월일 원본) 직접 삽입 금지. 내부 ID·익명화 맥락만 전달.
- JWT Access Token은 httpOnly 쿠키 또는 메모리 저장 (localStorage 금지).

---

## 13. 개발 환경

```sh
# 의존성 설치
bun install

# DB 마이그레이션
bun apps/server/db/migrate.ts

# 클라이언트 번들 (개발)
bun build apps/web/src/client.ts --outdir dist/assets --target browser --watch

# 서버 실행 (SSR + API, HMR)
bun --hot apps/server/main.ts
```

환경 변수 (`.env`):
```
ANTHROPIC_API_KEY=
JWT_SECRET=
DB_PATH=./data/mindful.db
NODE_ENV=development
```

---

# 개정 (Revisions)

## SSR 폴백 결정.v1 — 2026-05-10
> 기반: 본문 §6 SSR 구조 (v1)
> 사유: MVP 5일 일정 안에서 `bun-plugin-vue` + `vue/server-renderer.renderToString` 통합을 안정화할 시간이 없어, Phase 1에서 `apps/server/ssr-app.ts`를 "빈 셸 + 클라이언트 하이드레이션" 형태로 폴백 처리. 본 항목은 그 결정을 사후 ADR로 기록한다.
> 영향: 첫 화면이 즉시 렌더되지 않고 클라이언트 번들(`/assets/client.js`)이 마운트된 후에야 콘텐츠가 그려진다. SEO·초기 로딩 지표는 SPA 수준으로 회귀.
> 컨펌: 2026-05-10 사용자

**현재 동작 (v1 폴백):**

```
브라우저 첫 요청 (GET /*)
  → ssr-app.ts: buildShell() — 빈 <div id="app"></div> + window.__PINIA_STATE__ = {} 인라인
  → 응답 (HTML 셸만)
브라우저 수신 후
  → client.ts: createSSRApp(App) + pinia.state 복원 + app.mount("#app")
  → 클라이언트 렌더 → 정상 동작
이후 내비게이션
  → 본문 §6과 동일 (Vue Router + /api/v1/* fetch)
```

**본문 v1과의 차이:**

| 항목 | 본문 v1 | 현재 v1 폴백 |
|---|---|---|
| 첫 화면 HTML | 풀 렌더된 마크업 | 빈 `<div id="app">` 셸 |
| 초기 Pinia state | 서버에서 직렬화된 실제 상태 | 빈 객체 `{}` |
| renderToString 호출 | 매 요청 | 호출 안 함 |
| 사용자 체감 | 즉시 콘텐츠 | 짧은 흰 화면 → 마운트 후 콘텐츠 |

**진짜 SSR로 복귀 조건:**
- `bun-plugin-vue`로 SFC 서버 컴파일 안정화
- 페이지 컴포넌트 트리 전체가 SSR-safe (window/document를 onMounted 안에서만 접근하는지 검증)
- `window.__PINIA_STATE__` 직렬화 시 큰 객체(예: 운명의 서 페이지 본문)를 어디서 자르는지 정책 결정

위 조건이 충족되면 본 v1 폴백을 v2로 갱신하여 진짜 SSR로 전환한다. 그 전까지는 ssr-app.ts의 ADR 코멘트와 본 항목이 권위.
