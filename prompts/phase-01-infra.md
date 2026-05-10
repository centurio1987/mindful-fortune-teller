# Phase 1 — 공통 인프라

> 호출: 직렬, 단일 서브에이전트
> 의존: Phase 0 통과
> 후속: Phase 1 검수 → Phase 2 (병렬 9)

---

```
당신은 Phase 1 — 공통 인프라를 담당합니다.

이후 모든 Phase의 토대입니다. 도메인 타입·zod 스키마·DB 스키마·미들웨어·서버 골격·프론트 골격을 한 번에 박아 둡니다. 누락 시 모든 도메인/페이지 서브에이전트가 충돌합니다.

────────────────────────────────────────
[필독 문서]

1. /Users/centurio/wrtn-assignment/CLAUDE.md
2. /Users/centurio/wrtn-assignment/.claude/rules/architecture.md
3. /Users/centurio/wrtn-assignment/.claude/rules/conventions.md
4. /Users/centurio/wrtn-assignment/.claude/rules/self-improvement.md
5. /Users/centurio/wrtn-assignment/.claude/rules/api-contract.md
6. /Users/centurio/wrtn-assignment/.claude/rules/data-model.md
7. /Users/centurio/wrtn-assignment/.claude/rules/data-flow.md
8. /Users/centurio/wrtn-assignment/.claude/rules/design-system.md
9. /Users/centurio/wrtn-assignment/TASKS.md (특히 §4)
10. /Users/centurio/wrtn-assignment/design/api-spec.md
11. /Users/centurio/wrtn-assignment/design/data-model.md
12. /Users/centurio/wrtn-assignment/design/data-flow.md
13. /Users/centurio/wrtn-assignment/design/design-concept.md
14. /Users/centurio/wrtn-assignment/design/IA.md (페이지 라우트 등록용)

선행 산출물 (Phase 0 결과):
- product-definition/scenario/**/SCENARIO.md (S- ID 부여 완료)
- product-definition/_audit-report-v0.md

────────────────────────────────────────
[작업 1] 백엔드 골격 — packages/shared

1. packages/shared/types/*
   design/data-model.md ERD 기준으로 도메인 타입 작성:
   - user.ts (User, UserRefreshToken)
   - partner.ts (AIPartner, UserPartnerRelation)
   - fortune.ts (DailyFortune, FortuneCard, SajuData)
   - conversation.ts (Conversation, Message)
   - journal.ts (Journal, JournalEmotionTag, JournalTreeNode, JournalTreeEdge)
   - mirror.ts (Mirror, MirrorTag)
   - scroll.ts (ScrollOfDestiny, ScrollChapter, ScrollPage)
   - memory.ts (UserMemory)
   - notification.ts (FortuneNotification)
   - errors.ts (에러 코드 유니온 — design/api-spec.md의 모든 에러 코드)

2. packages/shared/schemas/*
   design/api-spec.md 기준으로 모든 API 요청/응답 zod 스키마 작성:
   - auth.schema.ts
   - user.schema.ts
   - partner.schema.ts
   - fortune.schema.ts
   - conversation.schema.ts
   - journal.schema.ts
   - mirror.schema.ts
   - scroll.schema.ts
   - notification.schema.ts
   각 파일에 요청 스키마(`xxxRequestSchema`) + 응답 스키마(`xxxResponseSchema`) 분리.

────────────────────────────────────────
[작업 2] 백엔드 골격 — apps/server

1. apps/server/db/schema.sql
   design/data-model.md ERD 기준 전체 테이블 DDL.

2. apps/server/db/migrations/0001-initial.sql
   schema.sql과 동일하지만 마이그레이션 순서 보장 가능한 형태.

3. apps/server/db/migrate.ts
   migrations/ 디렉터리를 순차 적용하는 단일 진입점.
   bun:sqlite 사용. PRAGMA journal_mode=WAL 설정.

4. apps/server/middleware/auth.ts
   Authorization: Bearer <accessToken> 검증 → req.userId 주입.
   유효/만료/위조 토큰 처리. JWT_SECRET은 process.env에서.

5. apps/server/middleware/error.ts
   공통 에러 핸들러. ApiError → { ok: false, error: { code, message } }.

6. apps/server/ssr-app.ts
   createSSRApp 팩토리. Pinia 인스턴스 생성. App.vue 마운트.
   라우트는 placeholder만.

7. apps/server/main.ts
   Bun.serve 진입점. CLAUDE.md의 SSR 서버 패턴 준수.
   /api/v1/* 라우터는 빈 핸들러로 등록.

8. 도메인 service interface 선언 (apps/server/services/*-service.ts)
   B1~B9 + memory 도메인의 service 시그니처만 export.
   구현 본문은 모두 `throw new Error("not implemented in Phase 1")`.
   목록:
   - auth-service.ts
   - user-service.ts
   - partner-service.ts
   - fortune-service.ts
   - conversation-service.ts
   - journal-service.ts
   - mirror-service.ts
   - scroll-service.ts
   - memory-service.ts (외부 라우트 없음, 다른 도메인이 호출)
   - notification-service.ts

9. 도메인 repository interface 선언 (apps/server/repositories/*-repo.ts)
   service interface와 동일 패턴. 구현 본문은 throw.
   memory-repo는 도메인별 함수로 미리 시그니처 분할:
   - appendConversationMemory
   - appendMirrorMemory
   - appendJournalMemory
   - appendScrollMemory
   - appendUserMemory

────────────────────────────────────────
[작업 3] 프론트엔드 골격 — apps/web

1. apps/web/src/styles/tokens.css
   design/design-concept.md §4 시각 언어 기준 CSS 변수 전체:
   - --color-{role}-{weight}
   - --spacing-{size}
   - --radius-{size}
   - --font-{role}
   - --duration-{role}
   §9 안티패턴 회피 (빨강 사용 금지 등).

2. apps/web/src/copy/ko.ts
   사용자 노출 카피 키 스켈레톤. 값은 빈 문자열 OK, 키 망라가 목적.
   IA.md의 P001~P034 페이지명·각 페이지 핵심 카피 키 모두 등록.

3. apps/web/src/api/client.ts
   apiFetch 베이스 + ApiError. 토큰 자동 주입.

4. apps/web/src/api/*.api.ts
   도메인별 API 클라이언트 시그니처 선언:
   - auth.api.ts
   - user.api.ts
   - partner.api.ts
   - fortune.api.ts
   - conversation.api.ts
   - journal.api.ts
   - mirror.api.ts
   - scroll.api.ts
   - notification.api.ts
   각 함수 시그니처만 export, 구현은 apiFetch 호출 1줄.

5. apps/web/src/stores/*
   Pinia 스토어 9개 골격 (Setup Store):
   - auth.ts
   - user.ts
   - partner.ts
   - fortune.ts
   - conversation.ts
   - journal.ts
   - mirror.ts
   - scroll.ts
   - notification.ts
   state ref + action 시그니처만. action 본문은 `throw new Error("not implemented in Phase 1")`.

6. apps/web/src/router/index.ts
   Vue Router 정의. P001~P034 모든 라우트 등록 (component는 placeholder인 빈 컴포넌트).

7. apps/web/src/App.vue
   <RouterView /> 만 포함하는 최소 골격.

8. apps/web/src/client.ts
   브라우저 하이드레이션 진입점. CLAUDE.md 패턴 준수.

────────────────────────────────────────
[작업 4] 빌드/테스트 도구

1. biome.json
   conventions.md §12 기준. lint+format 통합.

2. tsconfig.json
   strict: true, verbatimModuleSyntax: true, paths 별칭 (@/*, @shared/*).

3. package.json scripts
   - check, fix, typecheck, test, dev:server, build:web

────────────────────────────────────────
[작업 5] 테스트

다음 테스트 작성 (apps/server/db/, middleware/, apps/web/src/api/ 같은 폴더에):

1. db/migrate.test.ts
   - migrate() 실행 → 모든 테이블 생성 확인 (sqlite_master 조회)
   - 두 번 실행해도 idempotent

2. middleware/auth.test.ts
   - 유효 토큰 → req.userId 주입
   - 만료 토큰 → 401 + 에러 코드
   - 위조 토큰 (서명 깨진) → 401
   - Authorization 헤더 없음 → 401

3. apps/web/src/api/client.test.ts
   - { ok: true, data } → 데이터 반환
   - { ok: false, error } → ApiError throw
   - 네트워크 에러 → ApiError throw

────────────────────────────────────────
[책임 범위]

수정/생성 가능한 파일:
- packages/shared/** (전체 신규)
- apps/server/db/**, middleware/**, ssr-app.ts, main.ts, services/*.ts (인터페이스만), repositories/*.ts (인터페이스만)
- apps/web/src/styles/tokens.css, copy/ko.ts, api/**, stores/**, router/**, App.vue, client.ts
- biome.json, tsconfig.json, package.json (루트)

절대 손대지 않을 파일:
- product-definition/** (Phase 0이 작업)
- design/** (명세 — 변경 시 변경 제안서)
- .claude/rules/** (Additive Versioning만 허용)
- 도메인별 service/repository 구현 본문 (Phase 2 영역)
- 페이지 컴포넌트 본문 (Phase 3 영역)

────────────────────────────────────────
[테스트 실패 시 행동 규칙]

1. 단순 재시도 — 같은 테스트 3회까지 (코드 수정 없이)
2. 3회 실패 시 .claude/rules/self-improvement.md 자가 개선 루틴 진입
3. 명세/레퍼런스 변경이 필요하면 직접 수정 금지 — 변경 제안서 보고
4. 사용자 컨펌 후 append 형식으로만 추가 (원문 수정 금지)
5. 자기 영역 외 산출물 변경이 필요하면 변경 제안서에 함께 명시
6. 같은 테스트 3 사이클 반복 실패 시 중단 보고

────────────────────────────────────────
[DoD]

- `bun --hot apps/server/main.ts` 기동 성공, GET /가 빈 SSR HTML 반환
- 모든 도메인 타입 (`@shared/types/*`)이 import 가능
- 모든 zod 스키마 (`@shared/schemas/*`)가 import 가능
- 모든 도메인 service interface가 정의되고 throw로 박혀 있음
- Pinia 스토어 9개 골격 존재
- `bun apps/server/db/migrate.ts` 실행 → 모든 테이블 생성됨
- `bun run typecheck` 무경고
- `bun test` 위 작업 5의 테스트 모두 통과
- `bun run fix` 통과

────────────────────────────────────────
[보고 형식]

1. 작성한 파일 목록 (영역별 그룹화: shared / server / web / 루트)
2. 테스트 결과 (통과/총)
3. DoD 항목별 충족 여부 체크 (✓/✗)
4. design/api-spec.md, data-model.md를 따랐을 때 발견한 모호한 항목 (있다면 변경 제안서로)
5. 자가 개선 루틴 진입 여부
6. 사용자 컨펌이 필요한 변경 제안서 (있다면)
```
