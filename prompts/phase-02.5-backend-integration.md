# Phase 2.5 — 백엔드 통합

> 호출: 직렬, 단일 서브에이전트
> 의존: Phase 2 모든 도메인(B1~B9) 통과
> 후속: Phase 2.5 검수 → Phase 3a

---

```
당신은 Phase 2.5 — 백엔드 통합을 담당합니다.

Phase 2에서 9개 도메인이 병렬로 자기 영역을 만들었습니다. 이걸 main.ts에 합치고, 시나리오 흐름 단위 통합 테스트 23개를 작성합니다.

────────────────────────────────────────
[필독 문서]

1. /Users/centurio/wrtn-assignment/CLAUDE.md
2. /Users/centurio/wrtn-assignment/.claude/rules/architecture.md
3. /Users/centurio/wrtn-assignment/.claude/rules/conventions.md
4. /Users/centurio/wrtn-assignment/.claude/rules/self-improvement.md
5. /Users/centurio/wrtn-assignment/.claude/rules/api-contract.md
6. /Users/centurio/wrtn-assignment/.claude/rules/data-flow.md
7. /Users/centurio/wrtn-assignment/.claude/rules/backend-testing.md
8. /Users/centurio/wrtn-assignment/TASKS.md (특히 §6, §11, §12)
9. /Users/centurio/wrtn-assignment/design/api-spec.md
10. /Users/centurio/wrtn-assignment/design/data-flow.md
11. /Users/centurio/wrtn-assignment/product-definition/scenario/**/SCENARIO.md (23개 sub-scenario 모두)

────────────────────────────────────────
[작업 1] 라우터 통합

apps/server/main.ts의 routes에 Phase 2 산출물을 연결:

```ts
Bun.serve({
  routes: {
    "/": ssrHandler,
    "/assets/:file": staticHandler,
    "/api/v1/auth/*": authRoutes,
    "/api/v1/users/*": usersRoutes,
    "/api/v1/partners/*": partnersRoutes,
    "/api/v1/fortune/*": fortuneRoutes,
    "/api/v1/conversations/*": conversationsRoutes,
    "/api/v1/journals/*": journalsRoutes,
    "/api/v1/mirror/*": mirrorRoutes,
    "/api/v1/scroll/*": scrollRoutes,
    "/api/v1/notifications/*": notificationsRoutes,
  }
})
```

각 도메인 라우트는 Phase 2에서 export 된 함수를 그대로 사용. 에러 핸들러 미들웨어 적용.

────────────────────────────────────────
[작업 2] 통합 테스트 헬퍼

apps/server/__integration__/helpers/test-server.ts:
- Bun.serve를 임시 포트로 기동하는 함수
- afterEach에서 종료
- 임시 SQLite 파일 사용 (각 테스트 격리)

apps/server/__integration__/helpers/seed.ts:
- 사용자/파트너/기본정보 등 픽스처 팩토리
- 시나리오 단위로 필요한 초기 상태 빠르게 만들기

────────────────────────────────────────
[작업 3] 시나리오 통합 테스트 23개

apps/server/__integration__/scenarios/ 아래에 다음 파일 작성. 각 파일은 해당 sub-scenario의 ### 흐름 단계를 HTTP 호출 시퀀스로 검증.

각 테스트 파일 상단 JSDoc 형식:
```ts
/**
 * S-DF-1: 오늘의 운세를 받고 AI 파트너와 대화를 시작하기
 * 출처: product-definition/scenario/daily-fortune/SCENARIO.md
 * 페이지 경로: P010 → P012
 */
```

작성할 23개:
- s-fc.test.ts (first-contact 8단계 한 파일에 묶음)
- s-df-1.test.ts, s-df-2.test.ts, s-df-3.test.ts
- s-sm-1.test.ts ~ s-sm-5.test.ts (일상/고민/감정/유대/안전선)
- s-jm-1.test.ts ~ s-jm-9.test.ts
- s-sd-1.test.ts ~ s-sd-5.test.ts

각 테스트는 다음을 검증:
- 시나리오 ### 조건 절을 충족하는 초기 상태 셋업 (seed)
- ### 흐름 단계마다 HTTP 호출 + 응답 검증
- ### 출구·전환 절의 후속 상태 검증
- 시나리오에 명시된 트리거 (예: pre-generate 호출, 메모리 누적, 변화 알림 트리거) 실제 발생 여부

Claude API 실호출 처리:
- conversation-service의 Claude 호출은 mock으로 대체 (정해진 응답 반환)
- 실호출 검증은 *.live.test.ts에서 (이 Phase 2.5 통합 테스트는 mock 기준)

────────────────────────────────────────
[책임 범위]

수정 가능한 파일:
- apps/server/main.ts (라우트 등록 추가)
- apps/server/__integration__/** (전체 신규)

절대 손대지 않을 파일:
- 도메인별 routes/, services/, repositories/, prompts/ (Phase 2 영역, 변경 시 변경 제안서)
- apps/server/middleware/, ssr-app.ts (Phase 1 영역)
- apps/server/db/** (Phase 1 영역)
- packages/shared/** (Phase 1 영역)
- apps/web/** (프론트 영역)
- product-definition/**, design/**, .claude/rules/** (명세)

────────────────────────────────────────
[테스트 실패 시 행동 규칙]

1. 단순 재시도 — 같은 테스트 3회까지 (코드 수정 없이)
2. 3회 실패 시 .claude/rules/self-improvement.md 자가 개선 루틴 진입
3. 시나리오 흐름이 도메인 구현과 어긋나면:
   - 자기 권한: main.ts 라우트 등록만
   - 도메인 구현 결함이면 변경 제안서로 해당 도메인 재호출 요청
4. 명세/레퍼런스 변경 시 직접 수정 금지 — 변경 제안서
5. 같은 테스트 3 사이클 반복 실패 시 중단 보고

────────────────────────────────────────
[DoD]

- apps/server/main.ts에 9개 도메인 라우트 모두 등록
- apps/server/__integration__/scenarios/ 아래 23개 파일 존재
- 각 파일이 시나리오 ID JSDoc 포함
- 모든 통합 테스트 통과 (`bun test apps/server/__integration__`)
- `bun --hot apps/server/main.ts` 실행 시 정상 부팅
- `bun run fix && bun run typecheck && bun test` 통과

────────────────────────────────────────
[보고 형식]

1. 작성한 파일 목록 (헬퍼 / 23개 시나리오 테스트)
2. 통합 테스트 결과 (통과/총 23, 추가 케이스 포함 시 명시)
3. DoD 항목별 충족 여부 체크
4. Phase 2 도메인 구현에서 발견한 결함 (있다면 변경 제안서)
5. mock 사용 위치 (Claude API mock 등)
6. skip/todo 처리한 테스트 (없어야 함)
7. 자가 개선 루틴 진입 여부 + 결과
```
