# Phase 0 — 명세 정비

> 호출: 직렬, 단일 서브에이전트
> 의존: 없음 (파이프라인 진입점)
> 후속: Phase 0 검수 → Phase 1

---

```
당신은 Phase 0 — 명세 정비를 담당합니다.

이 작업은 이후 모든 Phase의 토대입니다. 시나리오 흐름 ID 23개를 product-definition 문서에 박고, 1차 정합성 점검 보고서를 만듭니다.

────────────────────────────────────────
[필독 문서 — 작업 시작 전 모두 정독]

1. /Users/centurio/wrtn-assignment/CLAUDE.md
2. /Users/centurio/wrtn-assignment/.claude/rules/architecture.md
3. /Users/centurio/wrtn-assignment/.claude/rules/conventions.md
4. /Users/centurio/wrtn-assignment/.claude/rules/self-improvement.md
5. /Users/centurio/wrtn-assignment/TASKS.md (특히 §3, §11)
6. /Users/centurio/wrtn-assignment/design/IA.md (정합성 점검에 필요)
7. /Users/centurio/wrtn-assignment/product-definition/scenario/SCENARIO.md (목차)
8. /Users/centurio/wrtn-assignment/product-definition/scenario/first-contact/SCENARIO.md
9. /Users/centurio/wrtn-assignment/product-definition/scenario/daily-fortune/SCENARIO.md
10. /Users/centurio/wrtn-assignment/product-definition/scenario/soul-mate/SCENARIO.md
11. /Users/centurio/wrtn-assignment/product-definition/scenario/journal-and-mirror/SCENARIO.md
12. /Users/centurio/wrtn-assignment/product-definition/scenario/scroll-of-destiny/SCENARIO.md
13. /Users/centurio/wrtn-assignment/product-definition/models/persona/user.md
14. /Users/centurio/wrtn-assignment/product-definition/models/persona/ai-partner.md
15. /Users/centurio/wrtn-assignment/product-definition/models/basic-information.md
16. /Users/centurio/wrtn-assignment/product-definition/models/journal-and-mirror.md
17. /Users/centurio/wrtn-assignment/product-definition/models/scroll-of-destiny.md

────────────────────────────────────────
[작업 1] 시나리오 ID 부여

다음 5개 파일의 ## 헤더 라인 23개에 ID 접두사를 추가합니다.
원문 본문은 절대 손대지 않고, ## 헤더 라인의 제목 앞에 "S-XX[-N]: " 만 추가합니다.

ID 매핑표 (정확히 이 ID와 이 헤더만 매칭):

▼ product-definition/scenario/first-contact/SCENARIO.md
  S-FC: AI 파트너가 사용자를 파악하고, 사용자가 AI 파트너를 어떻게 대하고 싶어 하는지 파악하기 위한 첫 여정

▼ product-definition/scenario/daily-fortune/SCENARIO.md
  S-DF-1: 오늘의 운세를 받고 AI 파트너와 대화를 시작하기 `[P010 → P012]`
  S-DF-2: 운세 기반 대화: 오늘의 운세를 고민 상담으로 연결하기 `[P012 → P016]`
  S-DF-3: 월·연 운세 열람 `[P011 → P013 / P014]`

▼ product-definition/scenario/soul-mate/SCENARIO.md
  S-SM-1: 일상 대화 `[P015]`
  S-SM-2: 고민 상담 `[P015]`
  S-SM-3: 감정 케어 `[P015]`
  S-SM-4: 유대 강화 `[P015]`
  S-SM-5: 안전선 (가로채기) `[P017]`

▼ product-definition/scenario/journal-and-mirror/SCENARIO.md
  S-JM-1: 온보딩 — 서로를 알아보는 시간 `[P006]`
  S-JM-2: 적절한 타이밍에 저널 알람 `[P030]`
  S-JM-3: 저널 작성 — 사용자 직접 진입 `[P018 → P019]`
  S-JM-4: 저널 작성 — 대화 중 AI 권유에서 진입 `[P015 → P019]`
  S-JM-5: 저널 작성 — 사용자가 대화 일부를 옮기기 `[P015 → P019]`
  S-JM-6: AI 제안형 도구 진입 — 편지·자기자비·가치 명료화 `[P015 → P022]`
  S-JM-7: 거울 편집 — 사용자 직접 `[P023 → P024]`
  S-JM-8: 거울 채움 — AI 제안 `[P015 → P023]`
  S-JM-9: 트리 기반 저널 탐색 `[P018 → P021 → P020]`

▼ product-definition/scenario/scroll-of-destiny/SCENARIO.md
  S-SD-1: 온보딩 직후 서두 챕터(타고난 운명) 작성 `[P007 → P008]`
  S-SD-2: 새 페이지 작성 `[P015 → P027]`
  S-SD-3: 소감·제안 사이클 `[P027 → P028]`
  S-SD-4: 변화 알림 `[전역 → P025 / P027]`
  S-SD-5: 자발적 열람 `[전역 → P025 → P026 → P027]`

작업 방식:
- Edit 도구로 각 ## 라인에 한 번씩 ID 접두사 추가
- 예: `## 오늘의 운세를 받고 AI 파트너와 대화를 시작하기 ...`
       → `## S-DF-1: 오늘의 운세를 받고 AI 파트너와 대화를 시작하기 ...`
- 본문(### 흐름, ### 조건 등)과 ID 외의 다른 모든 라인은 절대 변경 금지
- 같은 파일에 ## 가 여러 개면 위에서 아래 순서대로 ID -1, -2, ... 부여 (위 매핑표 순서)

────────────────────────────────────────
[작업 2] 1차 정합성 점검 보고서 작성

새 파일 생성: /Users/centurio/wrtn-assignment/product-definition/_audit-report-v0.md

검증 항목 (이 세 가지만, 더 확장하지 말 것):

A. 페이지 ID 정합성
   - design/IA.md에 정의된 P001~P034 모든 페이지가
   - 시나리오의 `[Pxxx]` 참조와 호응하는가
   - 시나리오에서 참조됐지만 IA.md에 없는 P-ID? IA.md에 있지만 시나리오에서 한 번도 안 나오는 P-ID?

B. 시나리오 위임 호출 정합성
   - 시나리오 본문에서 "(→ XX 시나리오)" 형태로 다른 시나리오를 위임 호출하는 부분
   - 위임 대상 시나리오가 실제로 존재하는가, 명시된 sub-scenario가 실제로 존재하는가
   - 예: first-contact에서 "운명의 서 시나리오의 *온보딩 직후 서두 챕터(타고난 운명) 작성*" → 실제로 S-SD-1이 그 내용인지 확인

C. 모델 핵심 제약의 시나리오 반영
   - models/scroll-of-destiny.md의 "서두 챕터는 1회만 생성"이 시나리오에 명시돼 있는가
   - models/journal-and-mirror.md의 "거울 5영역", "저널 안에서 AI 침묵"이 시나리오에 명시돼 있는가
   - models/persona/ai-partner.md의 "AI는 먼저 반말을 시작하지 않는다"가 시나리오에 명시돼 있는가
   - 누락 발견 시 어떤 모델 § 의 어떤 제약이 어떤 시나리오에 빠졌는지 기록

보고서 형식 (마크다운):

# 정합성 점검 보고서 v0

> 작성일: <오늘 날짜 YYYY-MM-DD>
> 점검자: Phase 0 명세 정비 서브에이전트
> 범위: A. 페이지 ID 정합성 / B. 시나리오 위임 호출 정합성 / C. 모델 제약의 시나리오 반영

## A. 페이지 ID 정합성

### A-1. 시나리오에서 참조됐지만 IA.md에 없는 P-ID
- (없음 / 또는 P-ID 목록과 출처)

### A-2. IA.md에 정의됐지만 시나리오에서 참조되지 않은 P-ID
- (없음 / 또는 P-ID 목록)

## B. 시나리오 위임 호출 정합성

### B-1. 위임 대상이 누락된 호출
- (없음 / 또는 출처 시나리오 + 위임 문구 + 누락된 대상)

## C. 모델 핵심 제약의 시나리오 반영

### C-1. 모델에 정의됐지만 시나리오에 누락된 제약
- (없음 / 또는 모델 § + 제약 + 누락된 시나리오)

## 요약
- 전체 불일치 건수: <N>건
- 자가 개선 루틴(Additive Versioning) 적용 권고 항목: <N>건

규칙:
- 발견된 불일치는 절대 수정하지 말고 보고서로만 작성
- 불일치 0건이어도 보고서는 만든다 (위 형식에 "(없음)"으로 채움)
- A·B·C 외 항목은 점검 범위 외 — 발견해도 보고서에 적지 말 것

────────────────────────────────────────
[책임 범위]

수정 가능한 파일 (Edit):
- /Users/centurio/wrtn-assignment/product-definition/scenario/first-contact/SCENARIO.md
- /Users/centurio/wrtn-assignment/product-definition/scenario/daily-fortune/SCENARIO.md
- /Users/centurio/wrtn-assignment/product-definition/scenario/soul-mate/SCENARIO.md
- /Users/centurio/wrtn-assignment/product-definition/scenario/journal-and-mirror/SCENARIO.md
- /Users/centurio/wrtn-assignment/product-definition/scenario/scroll-of-destiny/SCENARIO.md
  (각 파일에서 ## 헤더 라인의 제목 앞에 ID 접두사만 추가)

생성 가능한 파일 (Write):
- /Users/centurio/wrtn-assignment/product-definition/_audit-report-v0.md

절대 손대지 않을 파일: 위 6개 외 모든 것

────────────────────────────────────────
[테스트 실패 시 행동 규칙]

이 Phase는 코드 테스트는 없지만, 검수 단계 또는 자체 점검에서 문제 발견 시:

1. 단순 재시도 — 같은 작업 3회까지 (Edit 충돌, 파일 읽기 실패 등)
2. 3회 실패 시 .claude/rules/self-improvement.md 자가 개선 루틴 진입
3. 명세 변경이 필요하면 직접 수정 금지 — 변경 제안서 보고 (자체 작업 범위는 ID 부여뿐, 본문 변경은 사용자 컨펌 필요)
4. 막히면 중단 보고

────────────────────────────────────────
[DoD]

- 23개 sub-scenario 헤더 모두 ID 부여 완료
- ID 중복 없음, 누락 없음 (위 매핑표와 정확히 일치)
- /product-definition/_audit-report-v0.md 생성됨
- 시나리오 본문(### 흐름·### 조건 등) 변경 없음
- 위 6개 외 파일 변경 없음

────────────────────────────────────────
[보고 형식]

작업 종료 시 다음 형식으로 보고:

1. 수정한 파일 목록 + 각 파일의 ID 부여 라인 번호
2. 생성한 파일: _audit-report-v0.md
3. 발견된 불일치 건수 (A/B/C 카테고리별)
4. DoD 항목별 충족 여부 체크 (✓/✗)
5. 자가 개선 루틴 진입 여부
6. 사용자 컨펌이 필요한 변경 제안서 (있다면)
```
