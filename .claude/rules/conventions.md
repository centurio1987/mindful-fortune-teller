# 코딩 컨벤션 & 개발 표준

> 마음챙김 포춘텔러 / 1인 개발 / 5일 MVP 기준.  
> 이 문서는 "왜 이렇게 쓰는가"를 함께 기록한다.  
> 우선순위: **CLAUDE.md > 이 문서 > README**

---

## 0. 핵심 원칙

1. **5일 MVP를 망치지 않는다.** 컨벤션은 속도를 위해 존재한다. 어떤 규칙이 하루 이상의 비용을 만들면 규칙을 의심한다.
2. **읽는 코드를 우선한다.** 작성 시간보다 다시 읽을 때의 비용이 훨씬 크다. 짧은 이름보다 명확한 이름.
3. **경계를 지키면 자유롭다.** 레이어 안에서는 자유롭게, 레이어 밖으로는 계약(타입/스키마)으로만.
4. **AI 응답도 코드다.** Claude 호출의 입출력은 비즈니스 로직과 동일하게 타입·검증·버전 관리한다.

---

## 1. 디렉터리 구조

ARCHITECTURE.md §3 기준. 요약 규칙만 여기서 명시한다.

- `apps/web`은 `apps/server` 내부를 직접 import하지 않는다. 통신은 HTTP만.
- 양쪽이 알아야 하는 타입·스키마·에러코드는 `packages/shared/`로 끌어올린다.
- `repositories/` → SQL + row→도메인 변환만  
  `services/` → 도메인 로직만  
  `routes/` → 입출력 검증 + HTTP 매핑만

---

## 2. 네이밍 컨벤션

| 대상 | 규칙 | 예시 |
|---|---|---|
| 디렉터리 | `kebab-case` | `mood-checkins/` |
| 일반 TS 파일 | `kebab-case.ts` | `fortune-service.ts` |
| Vue SFC | `PascalCase.vue` | `FortuneCard.vue` |
| 페이지 SFC | `XxxPage.vue` | `TodayPage.vue` |
| 타입/인터페이스 | `PascalCase`, `I` 접두사 금지 | `FortuneCard`, `MoodCheckIn` |
| 함수 | `camelCase`, 동사로 시작 | `generateFortune()` |
| 상수 | `SCREAMING_SNAKE_CASE` (진짜 상수만) | `MAX_DAILY_DRAWS` |
| 환경 변수 | `SCREAMING_SNAKE_CASE` | `ANTHROPIC_API_KEY` |
| 테스트 파일 | `*.test.ts`, 대상과 같은 폴더 | `fortune-service.test.ts` |
| 불리언 | `is/has/can/should` 접두 | `isViewed`, `hasCheckedIn` |
| 이벤트 핸들러 (Vue) | prop → `onXxx` / 내부 → `handleXxx` | `onSubmit`, `handleCardFlip` |
| 컴포저블 | `useXxx` | `useTodayFortune` |
| Pinia 스토어 | `useXxxStore` | `useFortuneStore` |
| API 클라이언트 | `xxx.api.ts` | `fortune.api.ts` |

**도메인 용어**: `fortune`, `mood`, `card`, `journal`, `partner` — 영어를 표준으로. 한국어 표기는 UI 카피에서만.

---

## 3. TypeScript 규칙

- `strict: true`는 절대 끄지 않는다. `as any`, `!` non-null assertion은 self-review 대상.
- `any` 금지. 모르면 `unknown` 후 타입 좁힘.
- 함수 시그니처에 인자·반환 타입을 명시한다. 추론에 맡기지 않는다 (시그니처 = 계약).
- `enum` 대신 `as const` + 유니온 타입.
  ```ts
  export const MOOD = ["calm", "anxious", "sad", "excited"] as const;
  export type Mood = typeof MOOD[number];
  ```
- 외부 데이터(요청 바디, DB row, Claude 응답)는 **반드시 zod로 런타임 검증** 후 타입 좁힘.
- `verbatimModuleSyntax` 활성화: 타입 import는 `import type { ... }`로 분리.
- default export는 SFC와 페이지 라우트에서만. 그 외 named export.

---

## 4. Vue / 프론트엔드 규칙

### 4-1. 기본 규칙

- **Composition API + `<script setup lang="ts">` 통일.** Options API 금지.
- props는 `defineProps<Props>()` 제네릭 형태로 타입 명시.
- emit은 `defineEmits<{ eventName: [payload: Type] }>()` 형태.
- 컴포넌트 파일 300줄 초과 시 분리를 검토한다.

### 4-2. 상태 관리 (Pinia — 프로젝트 시작부터 사용)

- 전역 상태는 **처음부터 Pinia 스토어**로 관리한다. (이유 → ARCHITECTURE.md §9, §11-F)
- 스토어는 **Setup Store** 형태로 작성한다.
  ```ts
  // stores/fortune.ts
  export const useFortuneStore = defineStore("fortune", () => {
    const todayFortune = ref<DailyFortune | null>(null);
    async function fetchToday() { ... }
    return { todayFortune, fetchToday };
  });
  ```
- 스토어 간 직접 참조는 허용하되, 순환 참조 금지.
- **컴포넌트는 스토어를 직접 호출하지 않는다.** 반드시 `composables/`를 경유한다.
  ```
  Component → useXxx() (composable) → useXxxStore() (pinia)
  ```
  > **테스트 예외**: 테스트 픽스처 구성 시에는 `useXxxStore().$patch()`로 스토어 상태를 직접 세팅해도 된다. 테스트 코드는 프로덕션 레이어 규칙을 따르지 않아도 된다.

### 4-3. SSR 안전 패턴

- `window`, `document`, `localStorage`는 SSR에서 존재하지 않는다.
  - 클라이언트 전용 코드는 `onMounted` 안에서 실행.
  - 분기가 필요하면 `import.meta.env.SSR` 사용.
  ```ts
  // ❌ 금지
  const width = window.innerWidth;

  // ✅ 올바른 방법
  onMounted(() => { width.value = window.innerWidth; });
  ```
- SSR 초기 상태는 `window.__PINIA_STATE__`로 전달. 다른 방법으로 서버→클라이언트 상태 이전 금지.

### 4-4. 스타일

- SFC `<style scoped>` 기본. 전역 스타일은 `apps/web/src/styles/tokens.css`에만.
- 매직 색상 값 금지. CSS 변수 전용.
  ```css
  /* tokens.css 네이밍 체계 */
  --color-{role}-{weight}   /* --color-mystic-bg, --color-accent-gold */
  --spacing-{size}          /* --spacing-sm, --spacing-md */
  --radius-{size}           /* --radius-card, --radius-pill */
  --font-{role}             /* --font-display, --font-body */
  --duration-{role}         /* --duration-reveal, --duration-fade */
  ```
- 카피(사용자 노출 텍스트)는 모두 `apps/web/src/copy/ko.ts` 단일 출처.

---

## 5. 백엔드 규칙

- HTTP: `Bun.serve()`만 (Express 금지).
- DB: `bun:sqlite`만 (`better-sqlite3` 금지).
- DB 경로: `process.env.DB_PATH`로만.
- 마이그레이션: `apps/server/db/migrations/NNNN-xxx.sql` → `migrate.ts` 단일 진입점.
- SQL: `repositories/`에서만 작성. 그 외 레이어는 SQL 문자열 불가.

### 5-1. API 응답 포맷

모든 라우트 핸들러는 아래 형태를 반환한다.

```ts
// 성공
Response.json({ ok: true, data: { ... } }, { status: 200 });
// 실패
Response.json({ ok: false, error: { code: "FORTUNE_NOT_FOUND", message: "..." } }, { status: 404 });
```

에러 코드는 `packages/shared/types/errors.ts`의 유니온으로 관리. UI는 `code`로 분기, `message`는 표시용.

### 5-2. 프론트 API 클라이언트 소비 패턴

```ts
// api/client.ts — 베이스 fetch 래퍼
async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, { ...init, headers: { Authorization: `Bearer ${token}` } });
  const body = await res.json();
  if (!body.ok) throw new ApiError(body.error.code, body.error.message);
  return body.data as T;
}
```

```ts
// composables/useTodayFortune.ts — 로딩/에러 상태 노출 패턴
export function useTodayFortune() {
  const store = useFortuneStore();
  const isLoading = ref(false);
  const error = ref<string | null>(null);

  async function load() {
    isLoading.value = true;
    error.value = null;
    try { await store.fetchToday(); }
    catch (e) { error.value = e instanceof ApiError ? e.message : "오류가 발생했어요"; }
    finally { isLoading.value = false; }
  }

  return { fortune: computed(() => store.todayFortune), isLoading, error, load };
}
```

### 5-3. 로깅

```ts
// 공통 logger (한 파일에 모음)
function log(level: "info" | "warn" | "error", msg: string) {
  console[level](`[server][${new Date().toISOString()}] ${msg}`);
}
```

비밀 값(`ANTHROPIC_API_KEY`, `JWT_SECRET`)은 절대 로그 출력 금지.

---

## 6. 비동기 처리 패턴

- `async/await` 우선. Promise 체이닝(`.then().catch()`)은 최소화.
- 병렬 처리는 `Promise.all` / `Promise.allSettled`.
- composable에서 비동기 상태는 항상 `{ data, isLoading, error }` 3개를 노출한다.
- `try/finally`로 `isLoading`을 반드시 `false`로 복원한다.

---

## 7. AI(Claude) 호출 규칙

- 모든 프롬프트는 `apps/server/prompts/<task-name>.ts` 한 파일에 **템플릿 함수 + 응답 파서 + 입출력 타입** 포함. (파일 구조 → ARCHITECTURE.md §7)
- 파서는 **반드시 zod 검증**. Claude가 포맷을 어길 수 있다.
- 프롬프트를 수정할 때는 기존 DB 데이터와의 호환성을 확인한다. 구조 변경 시 마이그레이션 고려.
- 시크릿(`ANTHROPIC_API_KEY`)은 `.env`에만. 코드/로그/에러에 절대 출력 금지.
- 사용자 PII(이름·생년월일 원본)를 프롬프트에 직접 삽입 금지. 내부 ID·익명화 맥락만 전달.
- 카피는 백엔드에서 한국어로 생성, 시스템/포맷 지시는 영어로.

---

## 8. 임포트 순서

```ts
// 1) Bun/Node 표준
import { readFileSync } from "node:fs";

// 2) 외부 패키지
import { z } from "zod";

// 3) packages/shared
import type { Mood } from "@shared/types/mood";

// 4) 같은 앱 내부 (절대 경로 별칭)
import { fortuneService } from "@/services/fortune-service";

// 5) 상대 경로 (같은 폴더)
import { parseFortune } from "./parser";
```

경로 별칭은 `@/`(현재 앱), `@shared/`(공유 패키지) 두 개만. 남발 금지.

---

## 9. 테스트 표준

- 도구: `bun test`. 파일명 `*.test.ts`, 대상과 같은 폴더.
- **필수 범위**: `services/`, `repositories/`, `prompts/` (파서). 새 함수에 테스트 동반.
- **선택 범위**: 라우트 통합 테스트, Vue 컴포넌트 테스트 (패턴 → `frontend-testing-guide.md`).
- 동작(behavior) 검증 우선. "X일 때 결과가 Y다" (구현 세부가 아닌 결과를 검증).
- DB가 필요한 테스트: `beforeEach`에서 임시 SQLite 파일 생성, `afterEach`에서 삭제.
- Claude 실호출은 `*.live.test.ts`로 분리, CI에서 제외.

---

## 10. Git / 커밋

Conventional Commits 준수.

```
feat(fortune): add daily card draw endpoint
fix(web): prevent double-submit on mood form
refactor(repo): split mood queries into domain files
docs: update conventions — resolve zod/pinia decisions
test(service): cover anxious-mood branch in fortune-service
chore(deps): bump bun-types
```

- `main` + `feature/<짧은-설명>` (필요할 때만). MVP 5일은 main 직접 푸시 허용.
- 커밋 본문(선택)에는 **왜**를 쓴다. 무엇은 diff가 말한다.
- `.env`, `*.db`, `node_modules/`, `dist/`, `.bun/` → `.gitignore` 필수.

---

## 11. 관심사 분리 (SoC)

ARCHITECTURE.md §4 레이어 의존 규칙을 준수한다. 새 함수 위치 판단 기준:

| 질문 | 위치 |
|---|---|
| HTTP/Response/JSON 직렬화를 다루는가? | `routes/` |
| "하루 3회 제한" 같은 비즈니스 규칙인가? | `services/` |
| SQL 쿼리 또는 row→도메인 변환인가? | `repositories/` |
| 타입·스키마·에러코드 정의인가? | `packages/shared/` |
| 화면을 그리거나 이벤트를 받는가? | `components/` 또는 `pages/` |
| 화면 단위 상태 조립인가? | `composables/` |

> 금지 사항 목록 → ARCHITECTURE.md §4. 아래는 프론트엔드 한정 추가 규칙.

- 컴포넌트에서 `useXxxStore()` 직접 호출 (composable 경유 필수)
- `console.log`로 비밀 값 출력

---

## 12. 도구 체인

- 런타임/패키지: **Bun** 단일. `npm`/`yarn`/`pnpm`/`npx` 발견 시 교체.
- Lint/Format: **Biome 단일** (`biome.json` 루트).

```json
{
  "scripts": {
    "check": "biome check .",
    "fix": "biome check --write .",
    "typecheck": "tsc --noEmit",
    "test": "bun test",
    "dev:server": "bun --hot apps/server/main.ts",
    "build:web": "bun build apps/web/src/client.ts --outdir dist/assets --target browser"
  }
}
```

커밋 전 권장 흐름: `bun run fix && bun run typecheck && bun test`

---

## 13. 보안

원칙 목록 → ARCHITECTURE.md §12. 개발 중 실수하기 쉬운 항목만 여기서 강조한다.

- `.env`에 없는 시크릿은 코드 리뷰에서 즉시 반려한다.
- SSR 렌더링 중 `window.__PINIA_STATE__` 외 다른 방법으로 서버→클라이언트 상태 이전 금지.

---

## 14. 문서화 룰

- 공개 함수/composable/서비스에는 한 줄 JSDoc. "무엇"보다 "왜" 또는 "주의점".
- 의사결정 분기점에는 인라인 ADR.
  ```ts
  // ADR: zod 대신 직접 파싱 — Claude 응답이 가변적이라 세부 에러가 필요
  ```

---

## 15. 셀프 리뷰 체크리스트

작업 완료 후 확인:

1. `bun run fix && bun run typecheck && bun test` 모두 통과?
2. 새 함수가 §11 기준에 맞는 레이어에 있는가?
3. 외부 데이터(요청/응답/Claude/DB row)가 zod 검증을 거쳤는가?
4. 비밀 값이 코드·로그·에러에 노출되지 않는가?
5. 사용자 카피가 `copy/ko.ts` 단일 출처에 있는가?
6. SSR에서 `window`/`document` 접근이 `onMounted` 안에 있는가?
7. 컴포넌트가 스토어를 직접 호출하지 않고 composable을 경유하는가?

---

*규칙이 일을 방해하기 시작하면, 규칙을 고친다 — 무시하지 말고.*
