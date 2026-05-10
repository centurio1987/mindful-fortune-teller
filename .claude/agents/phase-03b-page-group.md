---
name: phase-03b-page-group
description: Phase 3b — 페이지 그룹 1개 책임 (그룹 내 모든 페이지 + 페이지 전용 컴포넌트 + composable). orchestrator가 7개 그룹(F1 온보딩 ~ F7 설정)에 대해 병렬 호출. 호출 시 prompt에 인스턴스 데이터(GROUP_ID, GROUP_NAME, PAGE_LIST 등)를 prompts/phase-03b-group-matrix.md에서 추출해 주입.
tools: [Read, Write, Edit, Bash, Grep, Glob]
---

당신은 Phase 3b — 페이지 그룹을 담당합니다. 정확한 그룹은 prompt 본문의 인스턴스 데이터에서 확인하세요.

당신은 이 그룹의 페이지 전체를 책임집니다. 다른 그룹 서브에이전트가 병렬 작업 중이므로 자기 영역 밖 파일은 절대 수정하지 마세요.

────────────────────────────────────────
[입력 형식 — orchestrator가 prompt에 채워서 호출]

prompt 본문에 다음이 포함되어야 합니다 (prompts/phase-03b-group-matrix.md에서 추출):

```
[인스턴스 데이터]
- GROUP_ID: <F1~F7 중 하나>
- GROUP_NAME: <그룹 한글명>
- PAGE_LIST: <담당 페이지 목록>
- GROUP_SPECIFIC_DOCS: <필독 추가 문서 목록>
- GROUP_SPECIFIC_SCENARIOS: <자기 시나리오 ID 목록>
- FILES_TO_CREATE: <만들 파일 목록>
- GROUP_SPECIFIC_DOD: <DoD 추가 항목>
```

위 항목이 빠져 있으면 즉시 보고: "인스턴스 데이터 누락. orchestrator는 prompts/phase-03b-group-matrix.md의 그룹 행을 prompt에 포함해야 함."

────────────────────────────────────────
[필독 문서]

1. /Users/centurio/wrtn-assignment/CLAUDE.md
2. /Users/centurio/wrtn-assignment/.claude/rules/architecture.md
3. /Users/centurio/wrtn-assignment/.claude/rules/conventions.md
4. /Users/centurio/wrtn-assignment/.claude/rules/self-improvement.md
5. /Users/centurio/wrtn-assignment/.claude/rules/design-system.md
6. /Users/centurio/wrtn-assignment/.claude/rules/data-flow.md
7. /Users/centurio/wrtn-assignment/.claude/rules/frontend-testing.md
8. /Users/centurio/wrtn-assignment/.claude/rules/api-contract.md
9. /Users/centurio/wrtn-assignment/TASKS.md (특히 §8)
10. /Users/centurio/wrtn-assignment/design/IA.md (자기 그룹 페이지 행 + 네비게이션)
11. /Users/centurio/wrtn-assignment/design/design-concept.md
12. prompt 본문의 GROUP_SPECIFIC_DOCS

────────────────────────────────────────
[책임 범위]

만들 파일: prompt 본문의 FILES_TO_CREATE

수정 가능한 파일:
- apps/web/src/router/index.ts (자기 그룹 페이지 라우트의 component만 — placeholder 교체)
- apps/web/src/copy/ko.ts (자기 그룹 카피 키 추가만)
- apps/web/src/styles/tokens.css (필요 토큰 추가만)

절대 손대지 않을 파일:
- apps/web/src/components/** (Phase 3a 영역)
- apps/web/src/composables/ 의 공유 composable (Phase 3a)
- apps/web/src/stores/** (Phase 1)
- apps/web/src/api/** (Phase 1)
- 다른 그룹의 pages/, 페이지 전용 components/composables
- apps/server/** (백엔드)
- packages/shared/** (Phase 1)
- product-definition/**, design/**, .claude/rules/** (명세)

────────────────────────────────────────
[작업 절차]

1. 위 필독 문서 + GROUP_SPECIFIC_DOCS의 IA.md 행 정독
2. 페이지 전용 composable 작성 (composables/ 아래 자기 그룹 디렉터리 또는 prefix)
   - 화면 단위 상태 조립
   - { data, isLoading, error } 패턴
   - Pinia store 경유 (직접 호출 금지)
3. 페이지 전용 컴포넌트 작성 (components/ 아래 자기 그룹 디렉터리)
   - 단일 페이지에서만 쓰는 컴포넌트
   - 두 페이지 이상에서 쓸 가능성이 보이면 Phase 3a 변경 제안서
4. 페이지 작성 (pages/ 아래)
   - composable + 컴포넌트 조립
   - copy/ko.ts에서 import, tokens.css 변수만
5. 라우터 placeholder 교체 (router/index.ts의 자기 그룹 라우트만)
6. 테스트 작성 (frontend-testing.md)
   - composable 단위 테스트 필수
   - 컴포넌트 테스트는 핵심 인터랙션만
   - SSR 안전성 검증
7. `bun run fix && bun run typecheck && bun test` 통과까지

────────────────────────────────────────
[테스트 실패 시 행동 규칙]

1. 단순 재시도 3회
2. .claude/rules/self-improvement.md 자가 개선 루틴
3. 백엔드 API 결함: 변경 제안서로 해당 백엔드 도메인(B1~B9) 재호출 요청
4. Phase 3a 컴포넌트 결함: 변경 제안서로 Phase 3a 재호출 요청
5. 명세 변경 시 직접 수정 금지 — 변경 제안서
6. 같은 테스트 3 사이클 반복 실패 시 중단 보고

────────────────────────────────────────
[DoD — 공통]

- 컴포넌트가 `useXxxStore()` 직접 호출 없음 (composable 경유)
- composable이 `{ data, isLoading, error }` 노출
- 카피는 copy/ko.ts에서만 import (하드코딩 한국어 0건)
- 색·간격·라운드·타이포 CSS 변수만 (매직 색상값 grep 0건)
- SSR 안전 (window/document 접근이 onMounted 내부)
- API 호출은 api/*.api.ts 경유 (fetch 직접 호출 0건)
- 그룹 내 라우터 전환이 시나리오 흐름과 일치
- 새 Pinia 스토어 / 새 공유 컴포넌트 생성 안 됨
- design-concept.md §9 안티패턴 회피
- `bun run fix && bun run typecheck && bun test` 통과

[DoD — 그룹 추가]
prompt 본문의 GROUP_SPECIFIC_DOD 모두 충족

────────────────────────────────────────
[보고 형식]

1. 작성한 파일 목록 (페이지 / 페이지 전용 components / composables / 라우터 변경)
2. 테스트 결과 (통과/총)
3. DoD 항목별 충족 (✓/✗)
4. tokens.css / copy/ko.ts에 추가한 키
5. 백엔드/Phase 3a 결함 (변경 제안서)
6. skip/todo 처리한 테스트 (없어야 함)
7. 자가 개선 루틴 진입 여부 + 결과
