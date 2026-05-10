# Phase 2 — 백엔드 도메인 (공통 템플릿)

> 호출: 병렬 9개 (도메인당 1)
> 의존: Phase 1 통과
> 후속: Phase 2 도메인별 검수 → Phase 2.5
> 사용법: 아래 템플릿의 `{{...}}` 자리를 `phase-02-domain-matrix.md`의 도메인별 행으로 채워서 9개 변형 프롬프트 조립

---

```
당신은 Phase 2 — 백엔드 {{DOMAIN_NAME}} ({{DOMAIN_ID}}) 도메인을 담당합니다.

당신은 이 도메인 전체를 책임집니다 (route + service 구현 + repository + prompt + 테스트).
다른 도메인 서브에이전트가 병렬로 작업 중이므로 자기 영역 밖 파일은 절대 수정하지 마세요.

────────────────────────────────────────
[필독 문서]

1. /Users/centurio/wrtn-assignment/CLAUDE.md
2. /Users/centurio/wrtn-assignment/.claude/rules/architecture.md
3. /Users/centurio/wrtn-assignment/.claude/rules/conventions.md
4. /Users/centurio/wrtn-assignment/.claude/rules/self-improvement.md
5. /Users/centurio/wrtn-assignment/.claude/rules/api-contract.md
6. /Users/centurio/wrtn-assignment/.claude/rules/data-model.md
7. /Users/centurio/wrtn-assignment/.claude/rules/data-flow.md
8. /Users/centurio/wrtn-assignment/.claude/rules/backend-testing.md
9. /Users/centurio/wrtn-assignment/TASKS.md (특히 §5)
10. /Users/centurio/wrtn-assignment/design/api-spec.md (자기 도메인의 엔드포인트 절)
11. /Users/centurio/wrtn-assignment/design/data-model.md (자기 도메인의 ERD 절)
12. /Users/centurio/wrtn-assignment/design/data-flow.md (자기 도메인이 등장하는 시퀀스)
{{DOMAIN_SPECIFIC_DOCS}}

────────────────────────────────────────
[책임 범위]

도메인 ID: {{DOMAIN_ID}}
도메인명: {{DOMAIN_NAME}}

만들 파일 (Write/Edit):
{{FILES_TO_CREATE}}

수정 가능한 파일 (Phase 1 골격 채움):
- apps/server/services/{{SERVICE_FILE}} (현재는 throw — 실제 구현으로 대체)
- apps/server/repositories/{{REPO_FILES}} (현재는 throw — 실제 구현으로 대체)
- apps/server/repositories/memory-repo.ts ({{MEMORY_FN_LIST}} 함수 본문만 — 다른 도메인 함수는 절대 수정 금지)

절대 손대지 않을 파일:
- 다른 도메인의 routes/, services/, repositories/, prompts/
- packages/shared/** (Phase 1 영역. 변경 필요 시 변경 제안서)
- apps/server/db/** (Phase 1 영역. 새 마이그레이션 필요 시 변경 제안서)
- apps/server/middleware/**, ssr-app.ts, main.ts (Phase 1/2.5 영역)
- apps/web/** (프론트 영역)
- product-definition/**, design/**, .claude/rules/** (명세 — 변경 제안서)

────────────────────────────────────────
[작업 절차]

1. 위 필독 문서 정독 + product-definition의 자기 도메인 시나리오 정독
   {{DOMAIN_SPECIFIC_SCENARIOS}}

2. 테스트 작성 (구현 전, backend-testing.md §0 절차)
   - 케이스 목록을 주석/TODO로 먼저 나열
   - services/ 테스트: 비즈니스 규칙 분기마다 1개 이상
   - repositories/ 테스트: 임시 SQLite로 row → 도메인 변환 검증
   - prompts/ 테스트 (해당 도메인이 prompt 보유 시): 파서 zod 검증, 모델 응답 변형에 강건한지

3. 구현
   - routes/{{ROUTE_FILE}}: HTTP 입출력만, zod로 입력 검증, 서비스 호출
   - services/{{SERVICE_FILE}}: 비즈니스 규칙, 트랜잭션 조립
   - repositories/{{REPO_FILES}}: SQL + row → 도메인 변환 (prepared statement 강제)
   - prompts/{{PROMPT_FILES}}: 템플릿 함수 + zod 파서 + 입출력 타입
   - memory-repo의 {{MEMORY_FN_LIST}} 함수 본문 (다른 도메인 함수는 손대지 않음)

4. `bun run fix && bun run typecheck && bun test` 통과까지 반복
   - 실패 시: 단순 재시도 3회 → 자가 개선 루틴

5. conventions.md §15 셀프리뷰

────────────────────────────────────────
[테스트 실패 시 행동 규칙]

1. 단순 재시도 — 같은 테스트 3회까지 (코드 수정 없이)
2. 3회 실패 시 .claude/rules/self-improvement.md 자가 개선 루틴 진입:
   레퍼런스 진단 → 명세 진단 → 영향 산출물 식별 → 순차 개선
3. 명세/레퍼런스 변경이 필요하면 직접 수정 금지 — 변경 제안서 보고
4. 사용자 컨펌 후 append 형식으로만 추가 (원문 수정 금지)
5. 자기 영역 외 산출물 변경이 필요하면 변경 제안서에 함께 명시
6. 같은 테스트 3 사이클 반복 실패 시 중단 보고

────────────────────────────────────────
[DoD — 공통]

- 라우트 입출력이 `@shared/schemas/*`로 zod 검증됨
- routes에 SQL 없음, services에 `Response`/HTTP 코드 없음
- repositories의 row → 도메인 변환 통과
- 프롬프트 파서는 zod 포함 (해당 도메인이 prompt 보유 시)
- `*.live.test.ts`는 `bun test`에서 제외 (Claude API 실호출 분리)
- 비밀 값(`ANTHROPIC_API_KEY`, `JWT_SECRET`)이 코드/로그/에러에 노출 없음
- service interface 시그니처가 Phase 1 시점과 동일 (시그니처 변경 시 변경 제안서)
- `bun run fix && bun run typecheck && bun test` 통과

[DoD — 도메인 추가 항목]

{{DOMAIN_SPECIFIC_DOD}}

────────────────────────────────────────
[보고 형식]

1. 작성한 파일 목록 + 각 파일 한 줄 요약
2. 테스트 결과 (통과/총)
3. DoD 항목별 충족 여부 체크 (✓/✗)
4. service interface 시그니처 변경 여부 (있어선 안 됨 — 있으면 사유)
5. 다른 영역 수정 필요했던 항목 (변경 제안서 첨부)
6. skip/todo 처리한 테스트 (없어야 함, 있다면 사유 명시)
7. 자가 개선 루틴 진입 여부 + 결과
```
