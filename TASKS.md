# TASKS.md — 마음챙김 포춘텔러 구현 분배

> 확정일: 2026-05-09
> 스택: Vue 3 · Bun · SQLite · Claude API · @wrtn/manse
> 함께 읽을 문서: `CLAUDE.md`, `.claude/rules/architecture.md`, `.claude/rules/conventions.md`, `.claude/rules/self-improvement.md`
> 서브에이전트 호출용 프롬프트: `prompts/` 디렉터리 (README.md에서 인덱스 확인)

---

## 1. 개요

5일 MVP를 7개 Phase로 분할하고, 각 Phase는 **검수 서브에이전트**의 반려 보고로 종결을 검증한다. 모든 구현 서브에이전트는 테스트 실패·반려 시 [`self-improvement.md`](.claude/rules/self-improvement.md)의 자가 개선 루틴을 따른다.

```
Phase 0 (명세 정비) ─ 직렬, 1명
   ↓
Phase 1 (공통 인프라) ─ 직렬, 1명
   ↓
Phase 2 (백엔드 도메인 9) ─ 병렬, 9명
   ↓
Phase 2.5 (백엔드 통합) ─ 직렬, 1명
   ↓
Phase 3a (프론트 공통 빌딩블록) ─ 직렬, 1명
   ↓
Phase 3b (페이지 그룹 7) ─ 병렬, 7명
   ↓
Phase 4 (최종 통합 E2E) ─ 직렬, 1명

각 Phase 종료 시: 검수 서브에이전트 (반려 보고만)
```

---

## 2. 공통 원칙

### 2.1 모든 서브에이전트가 작업 시작 전 반드시 읽을 문서

- `CLAUDE.md`
- `.claude/rules/architecture.md`
- `.claude/rules/conventions.md`
- `.claude/rules/self-improvement.md`
- 자기 작업과 관련된 `product-definition/` 명세 (자기 도메인의 시나리오 + 모델)
- (프론트의 경우) `design/IA.md` + `design/design-concept.md`
- 자기 작업이 트리거하는 `.claude/rules/*.md` 룰 (예: 백엔드는 `backend-testing.md`·`api-contract.md`·`data-model.md`·`data-flow.md`)

### 2.2 종결 게이트

각 Phase 종료 시 **모두** 통과해야 다음 Phase 진행 가능.

```sh
bun run fix && bun run typecheck && bun test
```

추가로 검수 서브에이전트가 통과 판정해야 한다. 검수 반려 시 자가 개선 루틴 진입.

### 2.3 테스트 무결성

- 테스트를 약화·삭제·skip·xtest 처리 금지
- "통과율 100%"를 위한 케이스 축소 금지
- 행동 검증 우선 (구현 세부 모방 X) — `backend-testing.md` §1·`frontend-testing.md` §1 준수

### 2.4 자가 개선 루틴

테스트 실패 또는 검수 반려 시 [`self-improvement.md`](.claude/rules/self-improvement.md):
1. 단순 재시도 3회
2. 자가 개선 루틴 4단계: 레퍼런스 → 명세 → 영향 산출물 → 외부 도움
3. 명세·레퍼런스 변경은 Additive Versioning + 사용자 컨펌

---

## 3. Phase 0 — 명세 정비 (직렬, 단일 서브에이전트)

이후 모든 Phase가 시나리오 ID로 매핑되므로 토대 작업.

### 3.1 산출물

**시나리오 ID 부여** — `product-definition/scenario/**/SCENARIO.md`의 모든 `##` 헤더에 ID 박기. 할당표는 §11 참조.

```markdown
## S-FC: AI 파트너가 사용자를 파악하고... (기존 본문 그대로)

## S-DF-1: 오늘의 운세를 받고 AI 파트너와 대화를 시작하기 ...
## S-DF-2: 운세 기반 대화: 오늘의 운세를 고민 상담으로 연결하기 ...
## S-DF-3: 월·연 운세 열람 ...
```

원문 본문은 손대지 않는다 — `##` 헤더 라인의 제목 앞에 `S-XX[-N]: ` 접두사만 추가.

**1차 정합성 점검 보고서** — `product-definition/_audit-report-v0.md` 생성. 다음 항목만 한정:
- IA.md에 등장하는 모든 페이지 ID(P001~P034)가 시나리오의 `[Pxxx]` 참조와 호응하는가
- 시나리오에서 위임 호출하는 다른 시나리오가 실제로 존재하는가
- models에 정의된 핵심 제약(예: "서두 챕터 1회만", "거울 5영역")이 시나리오에 반영돼 있는가

발견된 불일치는 **수정하지 않고 보고서로만 작성**. 사용자 컨펌 후 자가 개선 루틴의 Additive Versioning으로 반영한다.

### 3.2 DoD

- 23개 sub-scenario 헤더 모두 ID 부여 (§11 표와 일치)
- ID 중복/누락 없음
- 정합성 점검 보고서 생성 (불일치 0건이어도 보고서는 만든다)

### 3.3 검수 항목

- 모든 `##` 헤더가 `S-` 접두사로 시작하는가 (grep)
- ID 형식이 `S-{접두사}(-숫자)?` 패턴인가
- 보고서 파일 존재 여부

---

## 4. Phase 1 — 공통 인프라 (직렬, 단일 서브에이전트)

이후 모든 작업의 토대. 병렬화 금지. 누락 시 모든 도메인/페이지 서브에이전트가 충돌한다.

### 4.1 산출물 — 백엔드 골격

- `packages/shared/types/*` — User, AIPartner, Fortune, Conversation, Journal(+EmotionTag, +TreeNode/Edge), Mirror(+Tag), Scroll(+Chapter/Page), Memory, Notification 등 (`design/data-model.md` 기준)
- `packages/shared/types/errors.ts` — 에러 코드 유니온
- `packages/shared/schemas/*` — 모든 API 요청/응답 zod 스키마 (`design/api-spec.md` 기준)
- `apps/server/db/schema.sql` + `migrations/0001-initial.sql` + `migrate.ts`
- `apps/server/middleware/auth.ts`, `middleware/error.ts`
- `apps/server/ssr-app.ts` (라우트 미주입 골격)
- `apps/server/main.ts` (Bun.serve 진입점, `/api/v1/*`는 빈 라우터)
- **각 도메인 service interface 선언** — `apps/server/services/*-service.ts`에 export 시그니처만. 구현은 `throw new Error("not implemented")`. 의존성 있는 도메인의 병렬화 차단을 풀기 위함
- **memory 도메인의 service + repository 시그니처** — 외부 라우트 없음 확정. memory-repo는 도메인별 함수로 미리 시그니처를 잘라둔다 (예: `appendConversationMemory`, `appendMirrorMemory`)

### 4.2 산출물 — 프론트엔드 골격

- `apps/web/src/styles/tokens.css` — CSS 변수 전체 (color/spacing/radius/font/duration). `design/design-concept.md` §4 시각 언어 기준
- `apps/web/src/copy/ko.ts` — 카피 키 스켈레톤 (값은 빈 문자열 OK, 키 망라가 목적)
- `apps/web/src/api/client.ts` — `apiFetch` 베이스 + `ApiError`
- `apps/web/src/api/*.api.ts` — 도메인별 API 클라이언트 시그니처 선언
- `apps/web/src/stores/*` — Pinia 스토어 9개 골격 (state 타입 + action 시그니처만)
- `apps/web/src/router/index.ts` — P001~P034 모든 라우트 등록 (컴포넌트는 placeholder)
- `apps/web/src/App.vue`, `client.ts` — 하이드레이션 진입점
- `biome.json`, `tsconfig.json`, 경로 별칭(`@/`, `@shared/`)

### 4.3 테스트 요건

- 마이그레이션 실행 → 모든 테이블 생성 검증
- `auth.ts` 미들웨어 단위 테스트 (유효/만료/위조 토큰)
- `apiFetch`의 `ok:false` → `ApiError` 변환 단위 테스트

### 4.4 DoD

- `bun --hot apps/server/main.ts` 기동 후 `/`가 빈 SSR HTML 반환
- 모든 도메인 타입·스키마·service interface가 `import` 가능
- `bun run typecheck` 무경고
- `bun test` 위 테스트 모두 통과

---

## 5. Phase 2 — 백엔드 도메인 (병렬, 도메인당 1 서브에이전트)

각 서브에이전트는 **하나의 도메인 전체** 책임 (route + service 구현 + repository + prompt + 테스트).

### 5.1 도메인 분할

| # | 도메인 | 주요 산출물 | memory 부수 작성 |
|---|--------|------------|----------------|
| B1 | auth | `routes/auth.ts`, `services/auth-service.ts` 구현, `repositories/user-repo.ts`(인증부분), `repositories/refresh-token-repo.ts` | — |
| B2 | users | `routes/users.ts`, `repositories/user-repo.ts`(나머지), 기본정보 저장 → fortune pre-generate 트리거 | onboarding 진행 메모리 |
| B3 | fortune | `routes/fortune.ts`, `services/fortune-service.ts` 구현, `repositories/fortune-repo.ts`, `prompts/daily-fortune.ts`, `@wrtn/manse` 연동, FortuneCard 시드 | — |
| B4 | partners | `routes/partners.ts`, `repositories/partner-repo.ts` (5인 정적 시드), `repositories/user-partner-relation-repo.ts` | 친밀도/말투 메모리 |
| B5 | conversations | `routes/conversations.ts`, `services/conversation-service.ts` 구현, `repositories/conversation-repo.ts`, `prompts/conversation.ts`, `prompts/mirror-suggestion.ts` | 대화 누적 맥락 메모리 |
| B6 | journals | `routes/journals.ts`, `services/journal-service.ts` 구현, `repositories/journal-repo.ts` (+ tree node/edge), `prompts/journal-prompt.ts` | 키워드/감정 누적 메모리 |
| B7 | mirror | `routes/mirror.ts`, `services/mirror-service.ts` 구현, `repositories/mirror-repo.ts` (5영역) | 거울 단서 누적 메모리 |
| B8 | scroll | `routes/scroll.ts`, `services/scroll-service.ts` 구현, `repositories/scroll-repo.ts`, `prompts/scroll-page.ts` | 페이지 작성 신호 메모리 |
| B9 | notifications | `routes/notifications.ts`, `services/notification-service.ts` 구현 | — |

> **memory 도메인은 외부 라우트 없음**. service/repo 시그니처는 Phase 1에서 박혀 있고, 각 도메인이 자신의 맥락에 맞는 메모리 쓰기/읽기 구현을 부수 작성한다.

### 5.2 작업 절차 (도메인당)

1. 명세 읽기: `product-definition/` 자기 도메인 + `architecture.md` §7~10 + `design/api-spec.md`·`data-model.md`·`data-flow.md`
2. 테스트 작성 — services / repositories / prompts 단위 테스트. 행동 검증 우선
3. 구현
4. `bun test` 통과까지 반복 (실패 시 자가 개선 루틴)
5. `conventions.md` §15 셀프리뷰

### 5.3 DoD

- 라우트 입출력이 `@shared/schemas/*`로 zod 검증됨
- routes에 SQL 없음, services에 `Response`/HTTP 코드 없음
- repositories의 row → 도메인 변환 통과
- 프롬프트 파서는 zod 포함, `*.live.test.ts`는 `bun test`에서 제외
- 비밀 값(`ANTHROPIC_API_KEY`, `JWT_SECRET`)이 코드/로그/에러에 노출 없음

### 5.4 금지

- 다른 도메인의 파일 수정 (필요 시 변경 제안서 보고)
- `packages/shared` 신규 추가 (Phase 1 누락 발견 시 변경 제안서 보고)
- service interface 시그니처 변경 (변경 제안서 보고 후 Phase 1 담당이 수정)

---

## 6. Phase 2.5 — 백엔드 통합 (직렬, 단일 서브에이전트)

도메인별 산출물을 `main.ts`에 합치고 시나리오 흐름 단위 통합 테스트를 작성한다.

### 6.1 산출물

- `apps/server/main.ts`에 모든 라우트 등록
- `apps/server/__integration__/scenarios/<id>.test.ts` — §11 ID당 1개 (총 23개)
- `apps/server/__integration__/helpers/test-server.ts` — `Bun.serve` 인메모리 기동
- `apps/server/__integration__/helpers/seed.ts` — 픽스처 팩토리

### 6.2 통합 테스트 매핑

각 sub-scenario의 흐름 항목을 서버 레벨에서 1개 통합 테스트로 작성. 파일명은 시나리오 ID를 그대로 사용.

```
apps/server/__integration__/scenarios/
  s-fc.test.ts           ← first-contact 8흐름 단계를 한 파일에 묶음
  s-df-1.test.ts         ← daily-fortune sub-scenario 1
  s-df-2.test.ts
  s-df-3.test.ts
  s-sm-1.test.ts ... s-sm-5.test.ts
  s-jm-1.test.ts ... s-jm-9.test.ts
  s-sd-1.test.ts ... s-sd-5.test.ts
```

각 테스트 파일 상단 JSDoc에 시나리오 ID + 문서 경로 명시:
```ts
/**
 * S-DF-1: 오늘의 운세를 받고 AI 파트너와 대화를 시작하기
 * 출처: product-definition/scenario/daily-fortune/SCENARIO.md
 */
```

### 6.3 DoD

- 모든 라우트가 `Bun.serve` routes에 등록
- 23개 통합 테스트 파일 작성, 모두 통과
- `bun --hot apps/server/main.ts` 실행 시 정상 부팅

---

## 7. Phase 3a — 프론트 공통 빌딩블록 (직렬, 단일 서브에이전트)

페이지 분할 전에 두 페이지 이상에 등장하는 컴포넌트·composable을 끝낸다. IA.md 분석 기반.

### 7.1 산출물

**레이아웃 프리미티브**
- `BottomNav` — P010, P011, P015, P018, P023 (운세/소울메이트/저널/거울 탭)
- `AppHeader` — P010 외 다수 (운명의 서 책 아이콘, 설정 아이콘, 변화 알림 인디케이터)
- `LoadingSpinner`, `Modal`, `Toast`

**도메인 컴포넌트**
- `FortuneCard` — P010, P011, P012~P014
- `PartnerAvatarBackground` — P002, P004, P006, P007, P008, P015, P028
- `EmotionPalette` — P019, P020, P022, P027
- `DynamicPrompt` — P019, P022
- `JournalEntryCard` — P018, P020, P021
- `MirrorAreaCard` — P006, P023, P024
- `ScrollPageBody` — P008, P027
- `ChangeNotificationToast` — 전역 (운명의 서/거울 변화)

**공유 composable**
- `useAuth` — 로그인/토큰 갱신
- `useCurrentPartner` — 선택된 파트너·친밀도
- `useChangeNotification` — 변화 알림 토스트 트리거
- `useSafetyIntercept` — 위기 신호 가로채기 (P017로 라우팅, `data-flow.md` §2 alt 블록 준수)

### 7.2 DoD

- 카피는 `copy/ko.ts`만 사용 (필요한 키는 추가 가능)
- 색·간격·라운드·타이포는 CSS 변수만 (`design-concept.md` §4 준수, 안티패턴 §9 회피)
- props/emit 타입 명시, default export는 SFC만
- SSR-안전 (window 접근은 `onMounted` 내부)
- composable은 `{ data, isLoading, error }` 패턴 준수

---

## 8. Phase 3b — 페이지 그룹 (병렬, 그룹당 1 서브에이전트)

`design/IA.md` 네비게이션 구조 기반 그룹화. 페이지 단위 1:1보다 흐름 응집 단위로 묶는 게 합리적 — 같은 store/composable 공유, 페이지 간 전환이 유기적.

### 8.1 그룹 분할

| 그룹 | 페이지 | 책임 범위 |
|------|--------|-----------|
| F1 온보딩 | P001~P009 | 시퀀셜 플로우(이탈/재개) 일관성 |
| F2 홈+운세 | P010, P011, P012, P013, P014 | fortune store/composable 공유 |
| F3 소울메이트 | P015, P016, P017 | conversation store + sub-scenario 분기 + 안전선 가로채기 |
| F4 저널 | P018, P019, P020, P021, P022 | journal store + 트리 탐색 + AI 제안형 도구 |
| F5 거울 | P023, P024 | mirror store |
| F6 운명의 서 | P025, P026, P027, P028 | scroll store + 변화 알림 + 소감·제안 사이클 |
| F7 설정 | P029~P034 | form/toggle 위주 |

총 7그룹 = 서브에이전트 7명 병렬.

### 8.2 작업 절차 (그룹당)

1. 명세 읽기: 자기 그룹 페이지의 `design/IA.md` 행 + 관련 `product-definition/scenario/` 문서 + `architecture.md` §6, §9 + `design/design-concept.md`
2. 테스트 작성 — composable 단위 테스트 필수, 컴포넌트 테스트는 핵심 인터랙션만 선택 (`frontend-testing.md` 준수)
3. 구현
4. 통과까지 반복 (실패 시 자가 개선 루틴)

### 8.3 DoD

- 컴포넌트가 `useXxxStore()` 직접 호출 없음 (composable 경유)
- composable이 `{ data, isLoading, error }` 노출
- 카피 단일 출처 (`copy/ko.ts`), CSS 변수 준수
- SSR 안전
- API 호출은 `api/*.api.ts` 경유
- 그룹 내 라우터 전환이 시나리오 흐름과 일치

### 8.4 금지

- 새 Pinia 스토어 / 새 공유 컴포넌트 생성 (Phase 1/3a 누락 발견 시 변경 제안서 보고)
- 다른 그룹의 파일 수정
- 타 그룹 영역 침범 (`tokens.css`/`copy/ko.ts`에 자기 그룹 카피·토큰 추가는 OK)

---

## 9. Phase 4 — 최종 통합 E2E (직렬, 단일 서브에이전트)

`bun run build:web` + `bun --hot apps/server/main.ts` 기동 후 시나리오 문서의 흐름 항목 단위로 E2E 검증.

### 9.1 산출물

- `e2e/scenarios/<id>.e2e.test.ts` — §11 ID당 1개 (총 23개)
- `e2e/helpers/` — 공용 헬퍼

### 9.2 검증 범위

각 sub-scenario에 대해 자동화 E2E 1개 + 수동 점검. 자동화는 Phase 2.5 통합 테스트와 짝을 이루도록 ID로 매핑한다 — 같은 ID의 백엔드 통합 테스트와 프론트 E2E가 서로를 보강.

### 9.3 DoD

- 23개 시나리오 항목 자동화 E2E 통과
- 수동 점검 체크리스트 통과 (시나리오 문서의 흐름 단계 단위로)
- `conventions.md` §15 셀프리뷰 전 항목 점검
- 잔여 테스트 실패/타입 오류 0

---

## 10. 검수 서브에이전트

각 Phase 종료 시 별도 서브에이전트가 검수한다. **반려 보고만**, 코드 직접 수정 금지. 권한 분리로 검증 객관성 확보.

### 10.1 검수 범위 (모든 Phase 공통)

1. **테스트 무결성** — 추가/변경된 테스트 파일을 모두 읽고 다음 검출:
   - `skip`, `xtest`, `it.skip`, `test.skip`, `test.todo`
   - `expect(true).toBe(true)` 같은 형식적 통과
   - assertion이 빠진 케이스
   - 행동 검증인지 구현 세부 모방인지 표본 검사

2. **레이어 규칙 위반** (`architecture.md` §4, `conventions.md` §11):
   - routes에 SQL 작성
   - services에 `Response`/HTTP 상태코드
   - 컴포넌트의 직접 store 호출 (composable 경유 위반)
   - 컴포넌트의 `fetch` 직접 호출 (api 클라이언트 경유 위반)

3. **공통 자원 침범** — git diff로 자기 도메인/그룹 외 파일 수정 여부 확인

4. **DoD 항목별 충족** — 해당 Phase의 DoD 체크리스트를 한 줄씩 확인

### 10.2 Phase별 추가 검수 항목

- Phase 0: 모든 `##` 헤더가 `S-` 접두사로 시작 (grep `^## [^S]`)
- Phase 1: 마이그레이션 실행 + 기동 확인. service interface가 `throw new Error("not implemented")`로 박혀있는지
- Phase 2: 도메인별 service interface 시그니처 변경 없음 (Phase 1과 비교)
- Phase 2.5: 23개 통합 테스트 파일 존재, 모두 통과
- Phase 3a: 매직 색상값 grep (`#`, `rgb(`, `rgba(`)이 SFC에 없는지 — `tokens.css` 외에는 발견되면 안 됨
- Phase 3b: 컴포넌트의 `useXxxStore()` 직접 호출 grep
- Phase 4: 23개 E2E 파일 존재, 모두 통과 + 수동 점검 보고서

### 10.3 검수 서브에이전트 출력

```
[검수 결과]
- Phase: <X>
- 판정: 통과 / 반려
- 반려 시 위반 사항:
  - 항목 1: <파일:라인 — 설명>
  - 항목 2: ...
- DoD 체크:
  - [✓/✗] <항목 1>
  - [✓/✗] <항목 2>
```

반려 시 구현 서브에이전트가 위 사항만 고친 후 재검수를 요청한다.

---

## 11. 시나리오 흐름 ID 체계

### 11.1 ID 부여 규칙

각 시나리오 문서의 `##` 단위를 sub-scenario로 보고 ID를 부여한다.

| 문서 | ID 접두사 | sub-scenario 수 | ID 목록 |
|------|-----------|----------------|---------|
| `first-contact/SCENARIO.md` | `S-FC` | 1 | `S-FC` |
| `daily-fortune/SCENARIO.md` | `S-DF` | 3 | `S-DF-1`, `S-DF-2`, `S-DF-3` |
| `soul-mate/SCENARIO.md` | `S-SM` | 5 | `S-SM-1` ~ `S-SM-5` (일상/고민/감정/유대/안전선) |
| `journal-and-mirror/SCENARIO.md` | `S-JM` | 9 | `S-JM-1` ~ `S-JM-9` |
| `scroll-of-destiny/SCENARIO.md` | `S-SD` | 5 | `S-SD-1` ~ `S-SD-5` |

총 **23개 sub-scenario**.

### 11.2 형식

- ## 단위: `S-FC`, `S-DF-1`, `S-DF-2`, ..., `S-SM-1`, ..., `S-JM-1`, ..., `S-SD-1`, ...
- `### 흐름` 단계 참조 시: `.1`, `.2`, ... 부착 (예: `S-FC.4`, `S-SM-3.2`)
- 개정(Additive Versioning) 시: `S-DF-1.v2`, `S-DF-1.v3`...

### 11.3 매핑

- **Phase 2.5 통합 테스트**: `apps/server/__integration__/scenarios/<id>.test.ts`
- **Phase 4 E2E**: `e2e/scenarios/<id>.e2e.test.ts`
- 각 테스트 파일 상단 JSDoc에 ID + 문서 경로 명시
- 자가 개선 루틴 단계 2 (명세 진단)에서 이 ID로 역추적

---

## 12. 디렉터리 구조 (테스트 분리)

```
apps/server/
  __integration__/                ← Phase 2.5
    scenarios/
      s-fc.test.ts
      s-df-1.test.ts
      s-df-2.test.ts
      s-df-3.test.ts
      s-sm-1.test.ts ... s-sm-5.test.ts
      s-jm-1.test.ts ... s-jm-9.test.ts
      s-sd-1.test.ts ... s-sd-5.test.ts
    helpers/
      test-server.ts
      seed.ts

  routes/, services/, repositories/, prompts/  ← Phase 2 단위 테스트는 같은 폴더에 *.test.ts

apps/web/
  pages/, components/, composables/   ← Phase 3b 단위 테스트는 같은 폴더에 *.test.ts

e2e/                                ← Phase 4 (루트)
  scenarios/
    s-fc.e2e.test.ts
    ...
  helpers/
```

`bun test`는 모든 `*.test.ts`를 잡으므로, 통합만 분리 실행하려면 경로 필터:
```sh
bun test apps/server/__integration__   # 백엔드 통합만
bun test e2e                            # E2E만
```

---

## 13. 서브에이전트 프롬프트 템플릿

각 Phase에서 서브에이전트를 띄울 때 아래 형태로 프롬프트를 구성한다.

```
당신은 [Phase X / 도메인명 또는 그룹명]을 담당합니다.

[필독 문서 — 작업 시작 전 모두 정독]
- /Users/centurio/wrtn-assignment/CLAUDE.md
- /Users/centurio/wrtn-assignment/.claude/rules/architecture.md
- /Users/centurio/wrtn-assignment/.claude/rules/conventions.md
- /Users/centurio/wrtn-assignment/.claude/rules/self-improvement.md
- (트리거되는 .claude/rules/* 파일들)
- (프론트) /Users/centurio/wrtn-assignment/design/IA.md, design/design-concept.md
- 자기 영역 관련 product-definition/ 명세 파일들
- 자기 영역 관련 design/api-spec.md, data-model.md, data-flow.md 절들

[책임 범위]
- 만들 파일: [...]
- 수정 가능한 파일: [...]
- 절대 손대지 않을 파일: [위 외 모든 것]

[의존하는 선행 산출물]
- @shared/types/...
- @shared/schemas/...
- (프론트) Phase 3a 컴포넌트: [...]

[작업 절차]
1. 위 문서 모두 정독
2. 테스트 먼저 작성 ([구체 범위])
3. 구현
4. `bun run fix && bun run typecheck && bun test` 통과까지
5. conventions §15 셀프리뷰

[테스트 실패 시 행동 규칙]
1. 단순 재시도 — 같은 테스트 3회까지 (코드 수정 없이)
2. 3회 실패 시 .claude/rules/self-improvement.md 자가 개선 루틴 진입
3. 명세/레퍼런스 변경이 필요하면 직접 수정 금지 — 변경 제안서 보고
4. 사용자 컨펌 후 append 형식으로만 추가 (원문 수정 금지)
5. 자기 영역 외 산출물 변경이 필요하면 변경 제안서에 함께 명시
6. 같은 테스트 3 사이클 반복 실패 시 중단 보고

[DoD]
- [Phase별 DoD 복붙]

[보고 형식]
- 작성한 파일 목록 + 각 파일 한 줄 요약
- 테스트 결과 (통과/총)
- DoD 항목별 충족 여부 체크
- 인터페이스 변경 / 다른 영역 수정 필요했던 항목 (있다면)
- skip/todo 처리한 테스트 (없어야 함, 있다면 사유 명시)
- 자가 개선 루틴 진입 여부 + 결과
```

---

## 14. 사용자 부재 시 동작 규칙

사용자가 일정 시간 응답하지 않을 수 있다 (취침 등). 이 경우 다음 규칙을 따른다.

### 14.1 블로킹 vs 논블로킹

**논블로킹 (사용자 응답 대기 없이 진행)**
- 일반 파일 생성/수정/리팩터링/테스트 작성
- 다음 Phase 또는 다음 도메인/그룹으로의 이동 (의존성 충족 시)
- 검수 서브에이전트 호출 및 반려 처리
- 변경 제안서 작성 후 큐에 적재 (사용자 컨펌 대기)

**블로킹 (반드시 사용자 컨펌)**
- 중요한 파일 삭제 (`rm`, `unlink`, 디렉터리 삭제)
- 외부 시스템에 비가역적 영향 (실제 결제·배포·메일 발송 등)
- git history 재작성 (force push, rebase 등)
- 사용자가 작업 지시에서 명시적으로 "확인 필요"로 지정한 경계점

### 14.2 변경 제안서 처리 (사용자 부재 시)

자가 개선 루틴 단계 3에서 명세·레퍼런스 변경이 필요할 때:
1. 변경 제안서를 출력 (콘솔 보고)
2. **블로킹하지 않고** 같은 도메인/그룹 내 다른 작업으로 이동
3. 모든 작업이 변경 제안서 컨펌에 의존하는 막다른 골목에 도달하면 그때 중단·보고
4. 사용자 컨펌이 모이면 일괄 적용 후 보류된 작업 재개

### 14.3 보고

사용자가 부재했던 동안의 작업은 종료 보고 시 다음을 포함한다:
- 작성/수정/삭제된 파일 목록 (요약)
- 누적된 변경 제안서 목록
- 합리적 기본값으로 결정한 항목 (사후 검토용)
- 막혀서 진행 못한 항목

---

## 15. Phase 진행 체크리스트

| Phase | 직렬/병렬 | 서브에이전트 수 | 누가 검수 |
|-------|----------|---------------|----------|
| 0 | 직렬 | 1 | 검수 1 |
| 1 | 직렬 | 1 | 검수 1 |
| 2 | 병렬 | 9 | 검수 9 (도메인별) |
| 2.5 | 직렬 | 1 | 검수 1 |
| 3a | 직렬 | 1 | 검수 1 |
| 3b | 병렬 | 7 | 검수 7 (그룹별) |
| 4 | 직렬 | 1 | 검수 1 |

총 구현 서브에이전트 호출: **21회**, 검수 호출: **21회**, 합 **42회** + 자가 개선 루틴 반복.

---

*이 문서는 자가 개선 루틴(Additive Versioning)의 적용 대상이다. 변경 시 §15 위 또는 파일 끝에 `# 개정 (Revisions)` 섹션으로 추가한다.*
