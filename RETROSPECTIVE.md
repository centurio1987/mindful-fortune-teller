# RETROSPECTIVE — 5일 MVP 파이프라인 회고

> 작성일: 2026-05-10
> 범위: `ae15345` (Phase 0~4 통합 1차 완료) ~ `9ea359d` (라우트 통합 보강) + 이후 unstaged 보정
> 목적: 파이프라인 종료 후 등장한 결함들을 패턴화하고, `.claude/agents` 명세에서 빠졌던 태스크를 식별해 차기 파이프라인의 TASKS를 보정한다.

---

## 1. 사후에 드러난 결함의 양태

파이프라인이 “Phase 4 통과” 보고로 종결된 직후, 두 차례에 걸친 fix 커밋(`1fd9f1a`, `9ea359d`)과 작성 시점 unstaged 보정(scroll/partner/header 류)에서 회수된 결함을 9개 패턴으로 정리한다.

### A. Pinia 스토어 액션이 `// TODO: implement` 그대로 통과
`apps/web/src/stores/partner.ts`의 `setPartner`, `updateIntimacy`가 본문 비어 있는 채로 검수 통과. `speechTone` 필드 자체가 누락되어, IntimacyPage에서 톤을 골라도 GreetingPage 등 후속 페이지에 전파되지 않음.

### B. API 응답 envelope ↔ 클라이언트 디스트럭처링 불일치
- `GET /scroll`의 응답 형태와 `useScroll.loadScroll`의 디스트럭처(`{ scroll }`) 불일치
- `PageReactionRequestSchema.reaction`이 required → P027(감정만)/P028(반영만) 부분 업데이트가 서로를 덮어씀
- `ReflectionPage`가 존재하지 않는 `/scroll/.../reflection` POST를 호출 → best-effort navigate로 묻혀 reaction 저장 안 됨

### C. api-spec 엔드포인트 누락
`9ea359d`에서 뒤늦게 추가:
- `GET /scroll/chapters`, `/scroll/chapters/:id`, `/scroll/pages`, `/scroll/pages/:pageId`
- `POST /scroll/init` (S-SD-1 prologue 1회 생성 흐름)
- `GET/PATCH /notifications/settings`
- `DELETE /memory` 전체/항목별 분리

### D. 빌드/서빙 파이프라인 깨진 채 통과
`1fd9f1a`에서 회수:
- `bun-plugin-vue`가 빈 패키지여서 `@vue/compiler-sfc` 직접 통합 필요
- `/assets/*` 정적 라우트, `/styles/tokens.css` 직접 라우트 부재 → CSS/JS 404
- `client.css`(존재 X) 링크 → `tokens.css`로 수정
- 공유 컴포넌트 19개·`ko` globalProperties 미등록 → 페이지마다 import 보일러플레이트

### E. 테스트 인프라가 병렬 실행을 가정하지 않음
`9ea359d`에서 회수:
- `bunfig.toml` + `test-preload.ts`로 NODE_ENV/ANTHROPIC_API_KEY 강제
- `getDb()`에 `AsyncLocalStorage(withDb)` 도입 → SQLite 싱글톤 레이스 해소
- fortune pre-generate / journal tree 백그라운드 작업이 닫힌 in-memory DB 잡고 5초 timeout 죽는 문제

### F. 인증/세션 영속화 부재
`9ea359d`에서 회수:
- `useAuth`가 `mf_rt` localStorage에 refresh token 영속화 → 새로고침 후 세션 복원
- 라우터 lazy → eager + `meta.public` 가드 신설
- `RegisterPage` 자체가 누락되어 있었음

### G. 공통 미들웨어/서버 설정 누락
- 모든 Bun.serve 메서드 라우트에 `wrapMethods(withErrorHandler)` 일괄 적용 → `verifyAuth`가 throw하는 401 Response 누수 해소
- `idleTimeout: 60` 부재 → Claude API 30초+ 응답에서 connection timeout

### H. 한국어/모바일 UX 표준 항목 미반영
- IME composition 미처리 (Mirror/Onboarding에서 엔터 두 번)
- `AppHeader.backTo` prop 부재 → 페이지마다 back 버튼 ad-hoc 구현
- `ChangeNotificationToast` 자동 dismiss 타이머/`pause-on-hover` 누락
- BasicInfoEdit 저장 후 라우팅 부재
- mobile Safari `-webkit-tap-highlight-color: transparent`

### I. 시나리오 ↔ 페이지 ↔ API 3-way 정합성 깨짐
- IntimacyPage에서 톤 선택 → partner 스토어 미반영 → GreetingPage에서 톤 일관 적용 안 됨 (S-FC.3 DoD 위반)
- P027 emotion-only 저장이 P028 reaction 덮어씀 (S-SD-5 #4 위반)
- ScrollIntroPage가 prologue 없는 신규 사용자에게 빈 화면 (S-SD-1 1회 생성 흐름 빠짐)

---

## 2. 근본 원인 — `.claude/agents` 명세에서 빠진 항목

### Phase 1 — 가장 큰 누락 지점

| 빠진 태스크 | 현 명세의 한계 | 영향 패턴 |
|---|---|---|
| 빌드 end-to-end 작동 검증 | DoD가 “GET / 빈 SSR HTML 반환”에서 종료. 클라이언트 번들·정적 에셋이 200으로 떨어지는지 확인 항목 없음 | D |
| `bun-plugin-vue` 작동 검증 | “SFC 컴파일이 작동한다”를 가정. 빈 패키지 함정을 잡을 절차 부재 | D |
| `/assets/*`, `/styles/tokens.css` 정적 라우트 골격 | 작업 2의 main.ts 골격에 미포함 | D |
| Bun.serve 공통 설정 (`idleTimeout`, `wrapMethods`, `withErrorHandler`) | 미들웨어를 도입은 했으나 “모든 메서드 라우트에 일괄 적용”을 강제하는 헬퍼가 없음 | G |
| 테스트 인프라 (`bunfig.toml`+`test-preload.ts`, AsyncLocalStorage 격리) | 작업 5에 단일 단위 테스트만 있고 병렬 격리 디자인 없음 | E |
| 인증 영속화 골격 (`mf_rt` localStorage, `meta.public` 가드, RegisterPage) | useAuth 시그니처에 `login/logout/refresh`만 명시, 영속화 정책 부재 | F |
| 클라이언트 진입점 책임 분담 (전역 컴포넌트 등록, `ko` globalProperties) | Phase 1 client.ts가 단순 mount만. Phase 3a도 “stores 손대지 말라”고 명시 → 누구도 등록 책임 안 짐 | D |
| **Pinia 스토어 액션 본문 작성 책임자** | Phase 1: “action 본문은 throw”. Phase 3a/3b: “stores 금지”. 결과적으로 누구도 채우지 않음 | A |

### Phase 2 — 도메인 자율성의 부작용

| 빠진 태스크 | 현 명세의 한계 | 영향 |
|---|---|---|
| api-spec ↔ FILES_TO_CREATE 1:1 자가 점검 체크리스트 | 매트릭스가 파일 단위라 “시나리오에 등장하는 모든 엔드포인트가 라우트로 박혔는가” 미검증 | C |
| 응답 envelope 일관성 강제 | `apiSuccess`/`apiError` 헬퍼를 Phase 1이 안 박아 둬서 도메인마다 응답 구조가 자율 → 프론트 디스트럭처가 깨짐 | B |
| 시나리오 ↔ 엔드포인트 ↔ 페이지 호출 매핑 표 | 도메인 매트릭스에 ENDPOINT↔PAGE 매핑 컬럼 부재 | B, I |

### Phase 2.5 — “통합”이 라우트 합치기에 그침

| 빠진 태스크 | 영향 |
|---|---|
| 풀스택 부팅 검증 (SSR + 정적 + API 동시 떠 있는 상태에서 한 시나리오 라운드트립) | D |
| api-spec 전체 라우트 ↔ main.ts 매핑 diff 점검 | C |
| 공통 미들웨어 적용 일괄성 검증 | G |

### Phase 3a — 컴포넌트 스펙이 추상적

| 빠진 태스크 | 영향 |
|---|---|
| 표준 prop 시그니처 명시 (`AppHeader.backTo` 등) | H |
| `ChangeNotificationToast` 자동 dismiss + `pause-on-hover` 명시 | H |
| `useAuth` 영속화·새로고침 복원 정책 | F |

### Phase 3b — 흐름 검증 부재

| 빠진 태스크 | 영향 |
|---|---|
| 시나리오 ↔ 페이지 ↔ API 3-way 매핑 자가 점검 | I |
| 사용자 액션 완료 후 라우팅 흐름 명시 | H |
| IME composition / mobile Safari 표준 체크리스트 | H |
| Pinia 스토어 액션 본문 채울 책임자 (현재는 변경 제안서 마찰로 우회) | A |

### Phase 4 / Reviewer — 검수가 보고서 신뢰

| 빠진 태스크 | 영향 |
|---|---|
| `dist/assets/client.js`, `tokens.css` 200 검증 (E2E 부팅 직후) | D |
| 새로고침 후 세션 복원 시나리오 | F |
| Claude API timeout 시뮬레이션 | G |
| 검수 시 `stores/*.ts` 본문이 throw/TODO인지 grep | A |
| 검수 시 실제 부팅 (`bun run build:web && curl /assets/client.js`) 점검 | D |

---

## 3. 한 줄 진단

> Phase 1이 **“코드가 컴파일되고 첫 라우트가 200”** 까지만 검증하고, **빌드 산출물이 실제로 서빙되는지·테스트가 병렬에서 안전한지·세션이 새로고침을 견디는지** 를 DoD에 안 박았다. 그 위에서 Phase 2 도메인들이 **api-spec ↔ 라우트 1:1 자가 점검 없이** 각자 구현했고, **응답 envelope 통일 헬퍼가 부재**해서 프론트가 깨졌다. Phase 3a/3b는 **Pinia 스토어 액션 본문을 채울 책임자**를 명시 안 해서 TODO 스텁이 통과했고, **시나리오 ↔ 페이지 ↔ API 3-way 매핑** 검증 항목 부재로 흐름 충돌을 못 잡았다. Reviewer는 **보고서의 ✓ 표기를 신뢰**해서 실제 부팅·grep 점검을 안 했다.

---

## 4. 개선된 TASKS 명세 (패치 항목)

차기 파이프라인 또는 동등 규모 프로젝트 적용용. 현 `TASKS.md` 대비 **추가/변경할 항목만** 명시한다 (기존 항목 유지 가정).

### 4.1 Phase 1 — 산출물 보강

추가 산출물:

- **공통 응답 헬퍼**: `apps/server/lib/http.ts` — `apiSuccess<T>(data, status?)`, `apiError(code, message, status?)`. 모든 도메인이 반드시 이 헬퍼만 사용.
- **공통 미들웨어 래퍼**: `apps/server/lib/wrap.ts` — `wrapMethods({ GET, POST, ... })` 가 내부적으로 `withErrorHandler`를 일괄 적용. main.ts는 raw 핸들러를 직접 등록 금지.
- **DB 스코프**: `apps/server/db/index.ts` — `getDb()`를 `AsyncLocalStorage` 기반 `withDb(scope, fn)` 위에서 동작하도록. 테스트는 자기 스코프의 DB만 본다.
- **테스트 부트스트랩**: `bunfig.toml` + `apps/server/__test__/test-preload.ts` — `NODE_ENV=test`, `ANTHROPIC_API_KEY=""`(실호출 차단), `DB_PATH=:memory:?per-test` 강제.
- **정적 에셋 라우트**: main.ts 골격에 `/assets/:file`, `/styles/:file` 라우트 + MIME 매핑 포함.
- **Bun.serve 설정**: `idleTimeout: 60`(Claude API 응답 한계).
- **클라이언트 진입점**: `apps/web/src/client.ts`가 (1) Pinia 상태 복원, (2) 공유 컴포넌트 전역 등록, (3) `ko` 카피를 `app.config.globalProperties.$ko`에 노출, (4) router/pinia 마운트.
- **인증 영속화 골격**: `useAuth`에 `mf_rt` localStorage 영속화 정책 명시, 라우터 `meta.public` 가드, `RegisterPage` placeholder.
- **Pinia 스토어 액션 본문**: 본 phase에서 **action 본문까지 작성** (단, 외부 API 호출은 `api/*.api.ts`를 호출하는 1줄). `throw new Error("not implemented")` 금지.

DoD 추가:

- [ ] `bun run build:web` 후 `dist/assets/client.js`, `dist/assets/*.css` 산출물 존재
- [ ] 부팅 후 `curl /assets/client.js` → 200, `curl /styles/tokens.css` → 200
- [ ] `bun test` 10개 파일 동시 실행 시 SQLite 충돌 없이 통과
- [ ] localStorage에 refresh token 저장된 상태로 새로고침 → `/api/v1/auth/refresh` 자동 호출 후 세션 복원 (단위 테스트)
- [ ] 모든 Pinia 스토어 액션이 `// TODO`/`throw`로 종결되지 않음 (grep)
- [ ] 모든 라우트가 `wrapMethods` 경유 (raw `handler` 등록 grep 0건)
- [ ] 모든 응답이 `apiSuccess`/`apiError` 경유 (직접 `Response.json` grep 0건)

### 4.2 Phase 2 — 자가 점검 체크리스트 신설

도메인 매트릭스 컬럼 추가:

- `ENDPOINT_LIST`: api-spec.md에서 자기 도메인이 책임지는 모든 엔드포인트 (메서드 + 경로 + 시나리오 ID).
- `ENDPOINT_TO_PAGE`: 각 엔드포인트를 호출하는 페이지 ID 목록.
- `RESPONSE_SHAPE`: 응답 데이터 구조 (envelope 안의 `data` 형태). 예: `getScroll → ScrollOfDestiny & { chapters: (ScrollChapter & { pages: ScrollPage[] })[] }`.

작업 절차 추가:

1. 자기 `ENDPOINT_LIST`를 `routes/{ROUTE_FILE}` export 함수와 1:1 매핑 표로 작성 → 보고서에 첨부.
2. 모든 응답이 `apiSuccess(data)` 형태인지 셀프 grep.
3. 부분 업데이트가 필요한 엔드포인트는 zod 스키마에 `.optional()` + repo에서 `undefined` → “필드 보존” 시맨틱 명시.

DoD 추가:

- [ ] api-spec ↔ 라우트 매핑 표 100% 충족 (누락 0건)
- [ ] 모든 라우트가 `wrapMethods` + `apiSuccess`/`apiError` 사용
- [ ] 부분 업데이트 엔드포인트(P027/P028 같은 케이스)는 `undefined` 보존 시맨틱 단위 테스트 1건 이상

### 4.3 Phase 2.5 — 풀스택 라운드트립 검증

산출물 추가:

- `apps/server/__integration__/smoke/full-boot.test.ts` — `bun build:web` → `Bun.serve` 부팅 → (1) `GET /` HTML, (2) `GET /assets/client.js` 200, (3) `GET /styles/tokens.css` 200, (4) `POST /api/v1/auth/login` 라운드트립 1건.
- `apps/server/__integration__/smoke/spec-coverage.test.ts` — api-spec.md 파싱 → main.ts에 등록된 라우트와 set-diff. 누락된 엔드포인트 0건.

DoD 추가:

- [ ] full-boot 통과
- [ ] spec-coverage diff 0건
- [ ] 통합 테스트 23개에 “시나리오 흐름의 모든 API 호출이 실제로 발생했는지” assertion 포함 (mock 호출 카운트)

### 4.4 Phase 3a — 표준 시그니처 박제

작업 1 보강 (레이아웃 프리미티브):

- `AppHeader`: `props { title?, hasScrollNotification?, backTo? }`. `backTo`가 truthy면 좌측에 표준 back 버튼 자동 노출. `<slot name="left">`는 backTo가 없을 때만 사용.
- `ChangeNotificationToast`: `AUTO_DISMISS_MS = 4000`, `@mouseenter=pause / @mouseleave=resume`, `onBeforeUnmount(clearTimer)`. props 변경 시 watch로 새 타이머 시작.

작업 3 보강 (composable):

- `useAuth`: `mf_rt` localStorage 영속화/복원 정책. 새로고침 후 `tryRestoreSession()` 자동 호출. 단위 테스트 필수.
- 모든 composable에 SSR 가드: localStorage/window 접근은 `if (import.meta.env.SSR) return` 또는 `onMounted`.

DoD 추가:

- [ ] 모든 페이지에서 `AppHeader.backTo`로 back 버튼이 표현됨 (페이지에서 ad-hoc back 버튼 grep 0건 — Phase 3b가 검증)
- [ ] `useAuth` 새로고침 복원 단위 테스트 통과

### 4.5 Phase 3b — 시나리오 흐름 자가 점검

작업 절차 추가:

1. 자기 그룹의 페이지가 호출하는 모든 API 엔드포인트를 시나리오 ID와 함께 표로 작성 → 보고서.
2. **시나리오 ↔ 페이지 ↔ API 3-way 매핑** 자가 점검: 시나리오 흐름 단계마다 “어느 페이지가 어느 엔드포인트를 호출하고, 어느 스토어/composable을 거치는가” 한 줄.
3. 사용자 액션 완료 후 라우터 흐름(`router.push("/...")`)을 시나리오 출구 절과 대조.
4. 텍스트 입력 필드는 IME composition 가드 (`@compositionstart`/`@compositionend` + `isComposing` ref) 필수.

DoD 추가:

- [ ] 시나리오 ↔ 페이지 ↔ API 3-way 매핑 표 첨부 (누락된 흐름 단계 0건)
- [ ] 텍스트 입력 페이지 IME 가드 적용 (수동 점검 1건)
- [ ] 페이지 안에서 직접 만든 back 버튼 grep 0건 (모두 `AppHeader.backTo` 경유)
- [ ] 페이지가 `useXxxStore()` 직접 호출 grep 0건

### 4.6 Phase 4 — 부팅·세션·timeout E2E

작업 2 보강 (시나리오 E2E):

- 첫 케이스로 `boot.e2e.test.ts` 추가: 서버 부팅 직후 `GET /assets/client.js` 200, `GET /styles/tokens.css` 200, `GET /` HTML 안에 `<script src="/assets/client.js">` 포함.
- `auth-refresh.e2e.test.ts` 추가: 로그인 → localStorage에 `mf_rt` 저장 → 페이지 reload 시뮬레이션 → 자동 `/auth/refresh` → 세션 복원.
- `claude-timeout.e2e.test.ts` 추가: mock으로 35초 지연 → idleTimeout 60s에서 정상 응답.

DoD 추가:

- [ ] boot/auth-refresh/claude-timeout E2E 통과
- [ ] manual-checklist-report.md에 IME 입력·뒤로가기·새로고침 점검 항목 포함

### 4.7 Reviewer — 보고서 신뢰 금지

공통 검수 항목 추가:

- **F. 스텁 잔재 검출**: `stores/**`, `services/**`, `composables/**` 에서 `// TODO`, `throw new Error("not implemented")`, 빈 함수 본문(`{ }`만) grep. 1건이라도 발견되면 반려.
- **G. 응답 envelope 일관성**: `routes/**` 에서 `Response.json(` 직접 호출 grep, `apiSuccess|apiError` 외 응답 생성 0건.
- **H. 부팅 점검**(Phase 1, 2.5, 4 한정):
  ```sh
  bun run build:web
  bun apps/server/main.ts &
  PID=$!
  sleep 2
  curl -fsS http://localhost:$PORT/assets/client.js > /dev/null
  curl -fsS http://localhost:$PORT/styles/tokens.css > /dev/null
  curl -fsS http://localhost:$PORT/ | grep -q '<script.*client.js'
  kill $PID
  ```
  실패 시 반려.
- **I. api-spec 매핑 점검**(Phase 2.5, 4 한정): api-spec.md에서 추출한 엔드포인트 set ↔ main.ts 등록 set의 diff 0건.

---

## 5. 차기 적용 우선순위

| 우선순위 | 항목 | 사유 |
|---|---|---|
| 1 | Phase 1 응답 envelope 헬퍼 + wrapMethods 강제 | B/G — 도메인 자율성 가두는 가장 적은 비용 |
| 1 | Phase 1 빌드 end-to-end DoD + Reviewer H | D — 가장 늦게 발견되는 결함의 시발점 |
| 1 | Phase 1 Pinia 액션 본문 작성 책임 + Reviewer F | A — “TODO 채로 통과”의 직접 차단 |
| 2 | Phase 2 ENDPOINT_LIST + Phase 2.5 spec-coverage | C — 라우트 누락은 사후 발견 비용이 큼 |
| 2 | Phase 3b 시나리오 ↔ 페이지 ↔ API 3-way 매핑 | I — 흐름 충돌은 단위 테스트로 안 잡힘 |
| 3 | Phase 1 테스트 인프라 보강 + Phase 3a 표준 시그니처 | E/H — 점진 보강 가능 |

---

## 부록 A. 회수 결함 ↔ commit 매핑

- `1fd9f1a` — D 패턴 회수 (빌드 파이프라인)
- `9ea359d` — C/E/F/G 패턴 회수 (라우트 보강·테스트 격리·세션·미들웨어)
- unstaged 보정 — A/B/H/I 패턴 회수 (스토어·envelope·UX·시나리오 흐름)

## 부록 B. 사용한 분석 자료

- `git log -10` 및 각 commit의 본문
- `git diff HEAD` (40개 파일, 434+ / 166- 라인)
- `.claude/agents/orchestrator.md`, `phase-01-infra.md`, `phase-02-domain.md`, `phase-02.5-integration.md`, `phase-03a-frontend-common.md`, `phase-03b-page-group.md`, `phase-04-e2e.md`, `reviewer.md`
- `TASKS.md` Phase 0~Phase 2 절
