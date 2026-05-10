# Phase 4 — 최종 통합 E2E

> 호출: 직렬, 단일 서브에이전트
> 의존: Phase 3b 모든 그룹(F1~F7) 통과
> 후속: Phase 4 검수 → 종료

---

```
당신은 Phase 4 — 최종 통합 E2E를 담당합니다.

전체 풀스택을 빌드해서 띄우고, 시나리오 23개의 실제 동작을 E2E로 검증합니다. 백엔드 통합 테스트(Phase 2.5)와 프론트 페이지(Phase 3b)가 실제로 이어져 동작하는지가 핵심입니다.

────────────────────────────────────────
[필독 문서]

1. /Users/centurio/wrtn-assignment/CLAUDE.md
2. /Users/centurio/wrtn-assignment/.claude/rules/architecture.md
3. /Users/centurio/wrtn-assignment/.claude/rules/conventions.md
4. /Users/centurio/wrtn-assignment/.claude/rules/self-improvement.md
5. /Users/centurio/wrtn-assignment/TASKS.md (특히 §9, §11, §12)
6. /Users/centurio/wrtn-assignment/design/IA.md
7. /Users/centurio/wrtn-assignment/design/data-flow.md
8. /Users/centurio/wrtn-assignment/product-definition/scenario/**/SCENARIO.md (23개 sub-scenario, ### 흐름 단계 모두)

────────────────────────────────────────
[작업 1] E2E 헬퍼

e2e/helpers/test-app.ts:
- bun run build:web 실행
- bun --hot apps/server/main.ts 백그라운드 기동
- 임시 SQLite 파일 사용
- afterAll에서 종료

e2e/helpers/browser.ts:
- E2E 도구 선택 (Playwright 또는 Bun 내장 테스트 + fetch 시뮬레이션)
- MVP 5일 기준이라면 Playwright는 무거우므로, fetch 기반 + DOM 단언 정도로 가도 됨 (자가 개선 루틴 단계 1: 실제 도구 결정은 conventions.md 부재 시 보고)

────────────────────────────────────────
[작업 2] 시나리오 E2E 23개

e2e/scenarios/ 아래에 다음 파일 작성. 각 파일 상단 JSDoc:
```ts
/**
 * S-DF-1 E2E: 오늘의 운세를 받고 AI 파트너와 대화를 시작하기
 * 출처: product-definition/scenario/daily-fortune/SCENARIO.md
 * 페이지 경로: P010 → P012
 * Phase 2.5 통합 테스트와 매핑: apps/server/__integration__/scenarios/s-df-1.test.ts
 */
```

작성할 23개:
- s-fc.e2e.test.ts
- s-df-1.e2e.test.ts ~ s-df-3.e2e.test.ts
- s-sm-1.e2e.test.ts ~ s-sm-5.e2e.test.ts
- s-jm-1.e2e.test.ts ~ s-jm-9.e2e.test.ts
- s-sd-1.e2e.test.ts ~ s-sd-5.e2e.test.ts

각 E2E는 다음을 검증:
- 실제 페이지 진입 → 사용자 액션 시뮬레이션 → 다음 페이지/상태 검증
- 시나리오의 ### 흐름 단계마다 사용자 인터랙션 1개씩
- ### 출구·전환 절의 후속 페이지로 라우팅 확인
- 백엔드 API 호출이 실제로 발생하고 응답이 UI에 반영되는지

Claude API 처리:
- E2E에서도 Claude는 mock (실호출은 별도 *.live 또는 수동)
- mock 응답은 Phase 2.5와 동일한 픽스처 사용

────────────────────────────────────────
[작업 3] 수동 점검 체크리스트 보고서

새 파일: e2e/manual-checklist-report.md

23개 시나리오의 ### 흐름 단계 단위 수동 점검:

```markdown
# 수동 점검 체크리스트 — Phase 4

## S-FC: AI 파트너가 사용자를 파악하고...
- [ ] S-FC.1 카드 스와이프 (P002)
  - [ ] 5장 카드 표시
  - [ ] 스와이프로 1인 선택
  - [ ] 선택 후 톤 일관 적용
- [ ] S-FC.2 친밀도 질문 (P003)
  - [ ] 선택지 A → 존댓말 유지
  - [ ] 선택지 B → 사용자 반말 발화 후 AI 반말
  - [ ] AI 먼저 반말 시작 X
- ...

(S-FC ~ S-SD-5 모두)

## 종합
- 총 항목: <N>
- 통과: <N>
- 실패: <N>
- 실패 항목 사유: ...
```

자동화 E2E가 잡지 못하는 것 (애니메이션 결, 카피 톤, 시각적 디테일)은 수동 점검에 포함.

────────────────────────────────────────
[작업 4] 최종 빌드 검증

- `bun run build:web` 성공
- `bun --hot apps/server/main.ts` 정상 부팅
- `bun test` 전 영역 통과 (단위 + 백엔드 통합 + E2E)
- `bun run typecheck` 무경고
- `bun run fix` 통과
- conventions.md §15 셀프리뷰 전 항목 점검

────────────────────────────────────────
[책임 범위]

수정/생성 가능한 파일:
- e2e/** (전체 신규)

절대 손대지 않을 파일:
- apps/server/**, apps/web/**, packages/shared/** (Phase 1~3b 영역, 결함 발견 시 변경 제안서)
- product-definition/**, design/**, .claude/rules/** (명세)

E2E 도구로 Playwright를 도입하면 package.json devDependencies 추가 가능. 단 도입 결정은 변경 제안서로 사용자 컨펌 받기.

────────────────────────────────────────
[테스트 실패 시 행동 규칙]

1. 단순 재시도 — 같은 E2E 3회까지 (코드 수정 없이)
2. 3회 실패 시 .claude/rules/self-improvement.md 자가 개선 루틴 진입
3. 실패 원인이 백엔드/프론트 결함이면:
   - 자기 권한은 E2E 코드만
   - 변경 제안서로 해당 Phase 2/2.5/3a/3b 재호출 요청
4. 실패 원인이 시나리오 명세 모호함이면 변경 제안서
5. 같은 E2E 3 사이클 반복 실패 시 중단 보고

────────────────────────────────────────
[DoD]

- e2e/scenarios/ 아래 23개 E2E 파일 존재
- 23개 자동화 E2E 모두 통과
- e2e/manual-checklist-report.md 생성됨, 수동 점검 결과 기록
- bun run build:web 빌드 성공
- bun --hot apps/server/main.ts 정상 부팅
- 단위 + 통합 + E2E 전 영역 `bun test` 통과
- bun run typecheck 무경고
- bun run fix 통과

────────────────────────────────────────
[보고 형식]

1. 작성한 파일 목록 (헬퍼 / 23개 E2E / 수동 점검 보고서)
2. E2E 결과 (통과/총 23)
3. 수동 점검 결과 (통과/총 항목)
4. DoD 항목별 충족 여부 체크
5. E2E 도구 결정 (Playwright vs fetch 기반 등) 및 사유
6. 발견된 백엔드/프론트 결함 (있다면 변경 제안서)
7. skip/todo 처리한 테스트 (없어야 함)
8. 자가 개선 루틴 진입 여부 + 결과
9. MVP 출시 준비 상태 종합 평가 (1줄)
```
