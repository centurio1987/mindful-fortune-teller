# Phase 3a — 프론트엔드 공통 빌딩블록

> 호출: 직렬, 단일 서브에이전트
> 의존: Phase 2.5 통과
> 후속: Phase 3a 검수 → Phase 3b (병렬 7)

---

```
당신은 Phase 3a — 프론트엔드 공통 빌딩블록을 담당합니다.

페이지 그룹(F1~F7) 작업 전에 두 페이지 이상에 등장하는 컴포넌트와 composable을 끝냅니다. IA.md의 네비게이션 구조 분석으로 도출된 공통 자원입니다.

────────────────────────────────────────
[필독 문서]

1. /Users/centurio/wrtn-assignment/CLAUDE.md
2. /Users/centurio/wrtn-assignment/.claude/rules/architecture.md
3. /Users/centurio/wrtn-assignment/.claude/rules/conventions.md
4. /Users/centurio/wrtn-assignment/.claude/rules/self-improvement.md
5. /Users/centurio/wrtn-assignment/.claude/rules/design-system.md
6. /Users/centurio/wrtn-assignment/.claude/rules/data-flow.md
7. /Users/centurio/wrtn-assignment/.claude/rules/frontend-testing.md
8. /Users/centurio/wrtn-assignment/TASKS.md (특히 §7)
9. /Users/centurio/wrtn-assignment/design/IA.md (네비게이션 구조 + 페이지 표)
10. /Users/centurio/wrtn-assignment/design/design-concept.md (시각 언어, 안티패턴)
11. /Users/centurio/wrtn-assignment/product-definition/scenario/**/SCENARIO.md (인터랙션 결 파악)

────────────────────────────────────────
[작업 1] 레이아웃 프리미티브

apps/web/src/components/layout/ (또는 components/) 아래:

1. BottomNav.vue
   - P010, P011, P015, P018, P023 (홈/운세/소울메이트/저널/거울 탭)
   - 활성 탭 표시
   - props 없음. 라우터에서 현재 경로로 활성 결정

2. AppHeader.vue
   - 좌측: 운명의 서 책 아이콘 (변화 알림 펄스 + dot indicator)
   - 우측: 설정 아이콘
   - 변화 알림 상태는 useChangeNotification composable로

3. LoadingSpinner.vue
   - 전역 로딩 표시. 신비감을 헤치지 않는 결 (design-concept.md 안티패턴 회피)

4. Modal.vue
   - 차단형 모달. 운명의 서 변화 알림에는 사용 X (S-SD-4 — 토스트만)

5. Toast.vue
   - 5~7초 자동 사라짐. 변화 알림용 (S-SD-4, S-JM-8)

────────────────────────────────────────
[작업 2] 도메인 컴포넌트

apps/web/src/components/ 아래:

1. FortuneCard.vue
   - P010, P011, P012~P014에서 사용
   - 닫힌 상태 (한 줄 키워드만), 열린 상태 분리
   - 카드 펄스 애니메이션 (호기심 자극)
   - props: fortune, isOpen / emit: open, close

2. PartnerAvatarBackground.vue
   - P002, P004, P006, P007, P008, P015, P028에서 사용
   - 선택된 파트너 일러스트를 배경으로
   - useCurrentPartner composable 사용

3. EmotionPalette.vue
   - P019, P020, P022, P027에서 사용
   - 6~8개 한정 이모지+색 (B6 journals 도메인의 enum과 동기)
   - props: selected? / emit: select

4. DynamicPrompt.vue
   - P019, P022에서 사용
   - 한 줄 프롬프트 표시, 강제력 없음
   - props: prompt (string)

5. JournalEntryCard.vue
   - P018, P020, P021에서 사용
   - 저널 한 항목의 프리뷰 (날짜, 감정 태그 아이콘, 첫 한 줄)

6. MirrorAreaCard.vue
   - P006, P023, P024에서 사용
   - 거울 5영역 중 한 영역 카드
   - 흐릿/또렷 결 표현 (영역 비어있으면 흐릿한 카피)
   - props: area, tags, isBlurred?

7. ScrollPageBody.vue
   - P008, P027에서 사용
   - 운명의 서 산문 본문 렌더링
   - "이 시점의 갈래" 섹션 분리

8. ChangeNotificationToast.vue
   - 전역 (운명의 서/거울 변화)
   - useChangeNotification 트리거 시 5~7초 표시
   - 클릭 시 해당 페이지로 라우팅

────────────────────────────────────────
[작업 3] 공유 composable

apps/web/src/composables/ 아래:

1. useAuth.ts
   - 로그인 상태, 토큰 갱신
   - useAuthStore 경유
   - 반환: { user, isAuthenticated, isLoading, error, login, logout, refresh }

2. useCurrentPartner.ts
   - 선택된 파트너 정보 + 친밀도
   - usePartnerStore 경유
   - 반환: { partner, intimacy, isLoading, error }

3. useChangeNotification.ts
   - 변화 알림 토스트 트리거 큐
   - 다른 composable이 호출 → 토스트 자동 표시
   - 반환: { activeToast, trigger, dismiss }

4. useSafetyIntercept.ts
   - 위기 신호 가로채기 (data-flow.md §2 alt 블록)
   - 대화 응답에 안전 신호 포함 시 자동으로 P017로 라우팅
   - 반환: { onSafetySignal }

────────────────────────────────────────
[작업 4] 테스트

각 컴포넌트와 composable에 대해 (frontend-testing.md 준수):
- 컴포넌트: 핵심 인터랙션 1~2개 (props 변경 시 렌더, emit 발생 검증)
- composable: 모든 반환 함수의 행동 검증 (단위 테스트)

특히 검증해야 할 항목:
- useSafetyIntercept: 위기 신호 감지 시 P017 라우팅, ScrollPage/Mirror 자동 기록 안 함
- useChangeNotification: 차단형 모달이 아니라 토스트로 (5~7초)
- ChangeNotificationToast: 클릭 시 해당 페이지로 라우팅

────────────────────────────────────────
[책임 범위]

수정/생성 가능한 파일:
- apps/web/src/components/** (전체 신규)
- apps/web/src/composables/** (전체 신규)
- apps/web/src/styles/tokens.css (필요 토큰 추가만, 기존 키 변경 X)
- apps/web/src/copy/ko.ts (공통 컴포넌트용 카피 키 추가만)

절대 손대지 않을 파일:
- apps/web/src/pages/** (Phase 3b 영역)
- apps/web/src/stores/** (Phase 1 영역, 변경 시 변경 제안서)
- apps/web/src/api/** (Phase 1 영역)
- apps/web/src/router/** (Phase 1 영역)
- apps/server/** (백엔드 영역)
- packages/shared/** (Phase 1 영역)
- product-definition/**, design/**, .claude/rules/** (명세)

────────────────────────────────────────
[테스트 실패 시 행동 규칙]

1. 단순 재시도 — 같은 테스트 3회까지 (코드 수정 없이)
2. 3회 실패 시 .claude/rules/self-improvement.md 자가 개선 루틴 진입
3. 명세/레퍼런스 변경 시 직접 수정 금지 — 변경 제안서
4. 자기 영역 외 산출물 변경이 필요하면 변경 제안서에 함께 명시
5. 같은 테스트 3 사이클 반복 실패 시 중단 보고

────────────────────────────────────────
[DoD]

- 위 8개 도메인 컴포넌트 + 5개 레이아웃 프리미티브 + 4개 composable 작성
- 모든 카피는 copy/ko.ts에서 import (하드코딩 한국어 텍스트 없음)
- 모든 색·간격·라운드·타이포가 CSS 변수만 사용 (매직 색상값 grep 0건)
- 모든 SFC가 SSR-안전 (window/document 접근은 onMounted 내부)
- 모든 컴포넌트 props/emit 타입 명시
- composable이 `{ data, isLoading, error }` 패턴 준수
- design-concept.md §9 안티패턴 회피 (빨강 사용·글래스모피즘·게이미피케이션 카운터 등 없음)
- `bun run fix && bun run typecheck && bun test` 통과

────────────────────────────────────────
[보고 형식]

1. 작성한 파일 목록 (컴포넌트 / composable / 추가한 토큰·카피 키)
2. 테스트 결과 (통과/총)
3. DoD 항목별 충족 여부 체크
4. tokens.css에 추가한 키 (기존 키 변경 없음 확인)
5. copy/ko.ts에 추가한 키
6. 다른 영역 수정 필요했던 항목 (있다면 변경 제안서)
7. skip/todo 처리한 테스트 (없어야 함)
8. 자가 개선 루틴 진입 여부 + 결과
```
