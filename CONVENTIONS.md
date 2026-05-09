# 코딩 컨벤션 & 개발 표준 (초안 v0.1)

> 마음챙김 포춘텔러 / 1인 개발 / 5일 MVP 기준.
> 이 문서는 "왜 이렇게 쓰는가"를 함께 적어 두기 위한 초안이며, README · CLAUDE.md · ARCHITECTURE.md와 충돌이 생기면 **CLAUDE.md > 이 문서 > README** 순으로 우선합니다.

---

## 0. 적용 범위와 원칙

이 문서는 본 레포의 모든 TypeScript / Vue / Markdown 산출물에 적용된다. 다음 4가지 원칙을 모든 결정의 상위에 둔다.

1. **5일 MVP를 망치지 않는다.** 컨벤션은 속도를 위해 존재한다. 어떤 규칙이 하루 이상의 비용을 만들면 규칙을 의심한다.
2. **"읽는 코드"를 우선한다.** 작성 시간보다 다시 읽을 때의 비용이 훨씬 크다. 짧은 이름보다 명확한 이름.
3. **경계를 지키면 자유롭다.** 레이어 안에서는 자유롭게, 레이어 밖으로는 계약(타입/스키마)으로만 통한다.
4. **AI 응답도 코드다.** Claude 호출의 입력/출력은 비즈니스 로직과 동일하게 타입·테스트·버전 관리된다.

---

## 1. 디렉터리 구조 (제안)

README는 `client/` + `server/` 분리를 그렸지만, Bun 단일 런타임에 맞춰 다음과 같이 재정리한다.

```
wrtn-assignment/
├── apps/
│   ├── web/                    # Vue 3 + Vite (프론트엔드)
│   │   ├── src/
│   │   │   ├── pages/          # 라우트 단위 화면
│   │   │   ├── components/     # 재사용 UI
│   │   │   ├── composables/    # use* 훅 (상태/사이드이펙트)
│   │   │   ├── api/            # 백엔드 호출 클라이언트 (얇게)
│   │   │   ├── styles/         # 전역 CSS, 디자인 토큰
│   │   │   └── main.ts
│   │   └── index.html
│   └── server/                 # Bun.serve 백엔드
│       ├── routes/             # HTTP 진입점 (controller)
│       ├── services/           # 비즈니스 로직
│       ├── repositories/       # bun:sqlite 접근
│       ├── prompts/            # Claude 프롬프트 템플릿 + 파서
│       ├── db/                 # 스키마, 마이그레이션
│       └── main.ts
├── packages/
│   └── shared/                 # 양쪽이 공유하는 타입/스키마/상수
│       ├── types/
│       └── schemas/            # zod 스키마 (선택)
├── product-definition/         # 기획 산출물 (수정 금지 영역 아님)
├── CONVENTIONS.md              # 이 문서
├── CLAUDE.md
├── README.md
└── ...
```

**핵심 룰**
- `apps/web`은 `apps/server`의 내부 모듈을 직접 import하지 않는다. 통신은 HTTP만.
- 양쪽이 알아야 하는 타입은 `packages/shared/`로 끌어올린다.
- `repositories/`는 SQL과 row→도메인 변환만, `services/`는 도메인 로직만, `routes/`는 입출력 스키마 검증과 HTTP 매핑만.

---

## 2. 네이밍 컨벤션

| 대상 | 규칙 | 예시 |
| --- | --- | --- |
| 디렉터리 | `kebab-case` | `mood-checkins/` |
| 일반 TS 파일 | `kebab-case.ts` | `fortune-service.ts` |
| Vue SFC | `PascalCase.vue` | `MoodCheckIn.vue` |
| 페이지 SFC | `PascalCase.vue` 또는 `kebab-case.vue` 중 택1 (Vue Router 규칙에 맞춤) | `TodayPage.vue` |
| 타입/인터페이스 | `PascalCase`, 접두사 `I` 금지 | `FortuneCard`, `MoodCheckIn` |
| 타입 별칭 | `PascalCase`, 동사가 아닌 명사 | `FortuneRequest` |
| 함수 | `camelCase`, 동사로 시작 | `generateFortune()` |
| 상수 | `SCREAMING_SNAKE_CASE` (정말 상수일 때만) | `MAX_DAILY_DRAWS` |
| 환경 변수 | `SCREAMING_SNAKE_CASE`, prefix로 영역 표시 | `ANTHROPIC_API_KEY`, `DB_PATH` |
| 테스트 파일 | `*.test.ts`, 대상 파일과 같은 폴더 | `fortune-service.test.ts` |
| 불리언 | `is/has/can/should` 접두 | `isAnxious`, `hasCheckedInToday` |
| 이벤트 핸들러 (Vue) | `onXxx` (props) / `handleXxx` (내부) | `onSubmit`, `handleCardFlip` |
| 컴포저블 | `useXxx` | `useTodayFortune` |

**고유명사 규칙**: 도메인 용어는 영어를 1차 표준으로 둔다. `fortune`, `mood`, `card`, `mantra`, `journal`. 한국어 표기는 UI 카피에서만 쓴다.

---

## 3. TypeScript 규칙

- `strict: true`는 절대 끄지 않는다. 이미 `tsconfig.json`에 `noUncheckedIndexedAccess` 등 켜져 있으므로 우회 캐스팅(`as any`, `!` non-null assertion)은 코드 리뷰(혹은 self-review) 코멘트 대상이다.
- `any` 금지. 정말 모르면 `unknown` 후 좁히기.
- 함수 시그니처에 **인자/반환 타입을 명시**한다. 추론에 맡기지 않는다 (시그니처가 곧 계약).
- `enum` 대신 `as const` + 유니온 타입을 쓴다.
  ```ts
  export const MOOD = ["calm", "anxious", "sad", "excited"] as const;
  export type Mood = typeof MOOD[number];
  ```
- 외부에서 들어오는 데이터(요청 바디, DB row, Claude 응답)는 **반드시 런타임 검증** 후 타입 좁힘. zod를 1차 후보로 채택.
- `verbatimModuleSyntax`가 켜져 있으므로 타입 import는 `import type { ... }`로 분리한다.
- 파일당 default export는 SFC와 페이지 라우트에서만. 그 외에는 named export.

---

## 4. Vue / 프론트엔드 규칙

- **Composition API + `<script setup lang="ts">` 통일.** Options API 금지.
- 상태 관리는 우선 `ref/reactive` + composable로. Pinia는 전역 상태가 3개 이상 등장할 때 도입한다.
- 컴포넌트 props는 `defineProps<Props>()` 제네릭 형태로 타입 명시.
- 스타일은 SFC `<style scoped>`를 기본. 전역은 `apps/web/src/styles/tokens.css`(CSS 변수)로 모은다 — 디자인 컨셉(신비/타로톤)을 토큰으로 관리해야 일관성이 깨지지 않는다.
- 매직 색상 값 금지. 색은 `var(--color-mystic-violet)` 같은 CSS 변수로만 참조.
- 사용자에게 보이는 모든 카피는 `apps/web/src/copy/`(또는 i18n 도입 시 `locales/ko.json`)에 모은다. 톤앤매너의 단일 출처.

---

## 5. 백엔드 규칙 (Bun.serve / bun:sqlite)

- HTTP 서버는 `Bun.serve()`만 쓴다 (Express 금지 — CLAUDE.md 우선).
- DB는 `bun:sqlite`만 쓴다 (`better-sqlite3` 금지).
- DB 파일 경로는 `process.env.DB_PATH`로만 받는다 (Bun이 .env 자동 로드).
- 마이그레이션은 `apps/server/db/migrations/NNNN-xxx.sql` 형식으로 번호 + 요약 이름. 적용은 `apps/server/db/migrate.ts` 단일 진입점.
- SQL 쿼리는 `repositories/`에서만 작성. `services/`와 `routes/`는 SQL 문자열을 보지 않는다.
- 모든 라우트 핸들러는 다음 형태로 `{ ok, data, error }`를 반환한다:
  ```ts
  // 성공
  Response.json({ ok: true, data: { ... } }, { status: 200 });
  // 실패
  Response.json({ ok: false, error: { code: "VALIDATION", message: "..." } }, { status: 400 });
  ```
- 에러 코드는 `packages/shared/types/errors.ts`에 유니온으로 모음. UI는 `code`로 분기, `message`는 표시용.
- 로깅은 `console.*`을 그대로 쓰되, 한 함수만 거쳐 prefix를 통일한다 (`[server][2026-05-08T12:00] ...`).

---

## 6. AI(Claude) 호출 규칙

- 모든 프롬프트는 `apps/server/prompts/<task-name>.ts` 한 파일에 **템플릿 함수 + 응답 파서 + 입출력 타입**을 함께 둔다.
  ```ts
  // prompts/daily-fortune.ts
  export interface DailyFortuneInput { mood: Mood; recentJournal?: string; }
  export interface DailyFortuneOutput { card: string; mantra: string; suggestion: string; }
  export function buildDailyFortunePrompt(input: DailyFortuneInput): string { ... }
  export function parseDailyFortuneResponse(raw: string): DailyFortuneOutput { ... }
  ```
- 파서는 zod 등으로 **반드시 검증**한다. Claude가 형식을 어길 수 있다.
- 시크릿(`ANTHROPIC_API_KEY`)은 `.env`에만, 코드/로그/에러메시지에 절대 출력하지 않는다.
- 사용자에게 보여줄 카피는 백엔드에서 한국어로 생성하되, 시스템/포맷 지시는 영어로 — 톤은 일관성, 구조는 안정성.

---

## 7. 임포트 순서

위에서 아래로 그룹을 비우지 않고 한 줄 띄운다.

```ts
// 1) Bun/Node 표준
import { readFileSync } from "node:fs";

// 2) 외부 패키지
import { z } from "zod";

// 3) 우리 packages/shared
import type { Mood } from "@shared/types/mood";

// 4) 같은 앱 내부 (절대 경로)
import { fortuneService } from "@/services/fortune-service";

// 5) 상대 경로 (같은 폴더)
import { parseFortune } from "./parser";

// 6) 타입 전용 (위 그룹 안에서 import type 사용)
```

경로 별칭은 `tsconfig.json`의 `paths`로 `@/`(현재 앱), `@shared/`(공유 패키지)만 둔다. 별칭 남발 금지.

---

## 8. 테스트 표준

- 도구: `bun test`. 파일명은 `*.test.ts`, 대상 모듈과 같은 폴더에 둔다.
- **강제 범위**: `apps/server/services/**`, `apps/server/repositories/**`, `apps/server/prompts/**`(파서). 이 세 곳에 새 함수가 생기면 테스트도 같이 만든다.
- **선택 범위**: 라우트 통합 테스트 (시간이 남으면), Vue 컴포넌트 테스트 (MVP 이후).
- 테스트는 동작(behavior)을 검증한다. "X일 때 Y를 호출한다"가 아니라 "X일 때 결과가 Y다".
- DB가 필요한 테스트는 임시 SQLite 파일을 `beforeEach`에서 만들고 `afterEach`에서 지운다. 공유 상태 금지.
- AI 호출은 단위 테스트에서 모킹. 실제 호출은 별도 `*.live.test.ts`로 분리해 CI에서 끈다.

---

## 9. Git / 커밋 / 브랜치

- 1인 개발이라도 **Conventional Commits**를 쓴다. 한 달 뒤의 자신을 위해서.
  ```
  feat(fortune): add daily card draw endpoint
  fix(web): prevent double-submit on mood form
  refactor(repo): split mood queries
  docs: draft conventions
  test(service): cover anxious-mood branch
  chore(deps): bump bun types
  ```
- 브랜치 전략: `main` + 짧게 사는 `feature/<짧은-설명>` (필요할 때만). MVP 5일은 `main` 직접 푸시도 허용하되, 한 커밋에 한 가지 일만.
- 커밋 본문(선택)에는 **왜**를 쓴다 (무엇은 diff가 말함).
- `.env`, `*.db`, `node_modules/`, `dist/`, `.bun/`은 반드시 `.gitignore`에.

---

## 10. 관심사 분리 (SoC)

레이어를 다음 4개로 정의한다. 위 레이어는 아래 레이어를 안다. 아래 레이어는 위를 모른다.

```
[ Routes / Pages ]   ← HTTP/UI 입출력, 검증, 매핑만
       │
[ Services ]         ← 비즈니스 규칙, 트랜잭션 조립
       │
[ Repositories ]     ← DB SQL, row → 도메인 변환
       │
[ Domain Types ]     ← 순수 타입/스키마 (packages/shared)
```

**책임 분리 체크리스트** — 새 함수를 어디에 둘지 헷갈리면 다음을 묻는다.

- HTTP/`Response`/`Request`/JSON 직렬화를 만지는가? → `routes/`
- "프리미엄 사용자만 하루 3회까지" 같은 규칙을 결정하는가? → `services/`
- SQL을 쓰거나 row를 도메인 객체로 바꾸는가? → `repositories/`
- 외부 입출력 없이 데이터 모양만 정의하는가? → `packages/shared/types/`
- 화면을 그리거나 사용자 이벤트를 받는가? → `apps/web/src/components` 또는 `pages/`
- "오늘의 운세 입력 → 결과 호출 → 결과 보관" 같은 흐름을 조립하는가? → `apps/web/src/composables/`

**금지 사항(가장 자주 깨질 것 같은 것 우선)**
- 라우트 핸들러 안에서 직접 SQL 작성.
- 컴포넌트 안에서 `fetch` 직접 호출 (반드시 `apps/web/src/api/` 클라이언트 경유).
- 서비스가 `Response`나 HTTP 상태 코드를 다룸.
- `console.log`로 비밀 값 출력.
- 시크릿이나 API 키를 `packages/shared`에 두는 것.

---

## 11. 도구 체인 / 자동화

- 런타임/패키지 매니저: **Bun**. `npm`/`yarn`/`pnpm` 호출이 발견되면 교체.
- Lint/Format: **Biome 단일**. `biome.json`을 레포 루트에 두고 다음 스크립트를 `package.json`에 추가:
  ```json
  {
    "scripts": {
      "check": "biome check .",
      "fix": "biome check --write .",
      "typecheck": "tsc --noEmit",
      "test": "bun test",
      "dev:web": "cd apps/web && bun run dev",
      "dev:server": "bun --hot apps/server/main.ts"
    }
  }
  ```
- 커밋 전 권장 흐름: `bun run fix && bun run typecheck && bun test`.
- husky 등 pre-commit 훅은 5일 MVP에선 생략. 필요해지는 시점이 곧 도입 시점.

---

## 12. 보안 / 환경변수

- 모든 비밀 값은 `.env`에만. 레포에는 `.env.example`만 커밋.
- 사용자 입력은 어떤 경로로 들어오든 백엔드에서 **다시 검증**한다 (프론트 검증은 UX용).
- DB 파일은 `data/mindful.db` 형태로 레포 외부 또는 `data/`(gitignore) 폴더에 둔다.
- Claude 응답에 사용자 PII를 보내지 않는다. 사용자가 입력한 일기 텍스트라도, 식별자는 빼고 보낸다.

---

## 13. 문서화 룰

- 공개 함수/컴포저블/서비스에는 한 줄 JSDoc 주석. "무엇을 하는지"보다 "왜 존재하는지" 또는 "주의점"을 적는다.
- 의사 결정이 갈리는 지점에는 **인라인 ADR**: 코드 옆에 `// ADR: zod 대신 수동 검증 — Claude 응답이 가변적이라 더 자세한 에러가 필요`처럼.
- `product-definition/`은 기획 산출물. 코드 작성 중 새 결정이 생기면 이 문서나 ARCHITECTURE.md를 갱신한다.

---

## 14. 셀프 리뷰 체크리스트 (PR/병합 전)

1. `bun run check` / `bun run typecheck` / `bun test` 모두 초록인가?
2. 새로 만든 함수가 올바른 레이어에 있는가? (§10 체크리스트)
3. 외부에서 들어온 데이터가 검증을 거쳤는가? (요청/응답/Claude/DB row)
4. 비밀 값이 코드/로그/에러메시지에 노출되지 않는가?
5. 사용자에게 보이는 카피가 톤앤매너에 맞는가? (`copy/` 단일 출처)
6. README/ARCHITECTURE/CONVENTIONS와 새 코드가 충돌하지 않는가?

---

## 15. 미해결 / 추후 결정

- [ ] zod 도입 여부 (현재는 1차 후보로만 명시)
- [ ] Pinia 도입 시점 기준 (현재 "전역 상태 3개 이상")
- [ ] 라우트 통합 테스트의 범위
- [ ] i18n 도입 여부 (한국어 단일이면 `copy/` 폴더로 충분)
- [ ] AI 응답 캐시 정책 (하루 1회 같은 도메인 룰을 어디에 둘지)

---

*이 문서는 1인 개발자 자신과의 약속이다. 규칙이 일을 방해하기 시작하면, 규칙을 고친다 — 무시하지 말고.*
