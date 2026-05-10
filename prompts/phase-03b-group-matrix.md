# Phase 3b — 그룹 인스턴스 매트릭스

> `phase-03b-page-group.md` 템플릿의 `{{...}}` 자리를 채울 그룹별 데이터.
> 7개 그룹 = 7개 서브에이전트 (병렬 실행).

---

## F1 — 온보딩

- `{{GROUP_ID}}`: F1
- `{{GROUP_NAME}}`: 온보딩 (P001~P009)
- `{{PAGE_LIST}}`: P001 (스플래시), P002 (파트너 선택), P003 (친밀도 질문), P004 (첫 인사), P005 (기본 정보), P006 (거울 초기 채움), P007 (첫 사주/타로), P008 (운명의 서 서두 챕터), P009 (사용법 안내)
- `{{GROUP_SPECIFIC_DOCS}}`:
  - product-definition/scenario/first-contact/SCENARIO.md (S-FC, 8단계 흐름)
  - product-definition/scenario/scroll-of-destiny/SCENARIO.md S-SD-1 (서두 챕터)
  - product-definition/scenario/journal-and-mirror/SCENARIO.md S-JM-1 (거울 5영역 첫 채움)
  - product-definition/models/persona/ai-partner.md (5인 파트너)
  - product-definition/models/basic-information.md
- `{{GROUP_SPECIFIC_SCENARIOS}}`:
  - S-FC 전체 8단계
  - S-SD-1 (서두 챕터 1회만 생성)
  - S-JM-1 (거울 4영역, "요즘"은 묻지 않음)
- `{{FILES_TO_CREATE}}`:
  - apps/web/src/pages/onboarding/SplashPage.vue (P001)
  - apps/web/src/pages/onboarding/PartnerSelectPage.vue (P002)
  - apps/web/src/pages/onboarding/IntimacyPage.vue (P003)
  - apps/web/src/pages/onboarding/GreetingPage.vue (P004)
  - apps/web/src/pages/onboarding/BasicInfoPage.vue (P005)
  - apps/web/src/pages/onboarding/MirrorInitPage.vue (P006)
  - apps/web/src/pages/onboarding/FirstFortunePage.vue (P007)
  - apps/web/src/pages/onboarding/ScrollIntroPage.vue (P008)
  - apps/web/src/pages/onboarding/GuidePage.vue (P009)
  - 페이지 전용 컴포넌트: CardSwipeStack.vue (P002·P003 카드 스와이프), GreetingResponseChoices.vue (P004), BasicInfoForm.vue (P005), 등
  - composables: useOnboardingFlow.ts (단계 진행/이탈/재개), useCardSwipe.ts, useBasicInfoForm.ts, useMirrorInitDialog.ts
  - 위 파일들의 *.test.ts
- `{{GROUP_SPECIFIC_DOD}}`:
  - 단계별 이탈/재개 동작: 다음 진입 시 이탈한 단계부터 재개 (S-FC.조건)
  - 거울 4영역에서 이탈 시 진행분 보존, 더 묻지 않고 메인 안착 (S-FC.4 출구)
  - "AI는 먼저 반말을 시작하지 않는다" — 친밀도 B 선택 + 사용자 반말 발화 시점부터만 AI 반말 (S-FC.2)
  - "태어난 시간 모름" 옵션 노출 (S-FC.4)
  - 거울 4영역 모두 스킵 가능 (각 영역 거부·스킵 버튼)
  - 서두 챕터는 1회만 생성 (재방문 시 재생성 X)

---

## F2 — 홈+운세

- `{{GROUP_ID}}`: F2
- `{{GROUP_NAME}}`: 홈+운세 (P010~P014)
- `{{PAGE_LIST}}`: P010 (메인 홈), P011 (운세 카드 목록), P012 (일 운세 상세), P013 (월 운세 상세), P014 (연 운세 상세)
- `{{GROUP_SPECIFIC_DOCS}}`:
  - product-definition/scenario/daily-fortune/SCENARIO.md (S-DF-1~3)
  - product-definition/models/basic-information.md
- `{{GROUP_SPECIFIC_SCENARIOS}}`:
  - S-DF-1: 오늘의 운세 발급/열람 (P010 → P012)
  - S-DF-2: 운세 기반 대화 진입 (P012 → P016)
  - S-DF-3: 월·연 운세 열람 (P011 → P013/P014)
- `{{FILES_TO_CREATE}}`:
  - apps/web/src/pages/HomePage.vue (P010)
  - apps/web/src/pages/fortune/FortuneListPage.vue (P011)
  - apps/web/src/pages/fortune/DailyFortunePage.vue (P012)
  - apps/web/src/pages/fortune/MonthlyFortunePage.vue (P013)
  - apps/web/src/pages/fortune/YearlyFortunePage.vue (P014)
  - 페이지 전용 컴포넌트: ActionFrameDisplay.vue ("조심·집중·예방"), FortuneTimelineMap.vue (월·연 운세의 흐름 지도)
  - composables: useTodayFortune.ts, useMonthlyFortune.ts, useYearlyFortune.ts, useFortuneToConversation.ts (P012 "이야기하기")
  - 위 파일들의 *.test.ts
- `{{GROUP_SPECIFIC_DOD}}`:
  - P010 진입 시 오늘의 운세 카드 자동 표시 (S-DF-1.1)
  - P012 진입 시 viewed=true 호출 (POST /fortune/today/view)
  - "이야기하기" 버튼 → conversation 생성 + P016 라우팅 (S-DF-2)
  - 길흉 판정 카피 회피 (흐름·방향성으로 서술된 fullContent를 그대로 표시)
  - 사용자가 응하지 않아도 강제하지 않음 (카드 닫기 가능)

---

## F3 — 소울메이트

- `{{GROUP_ID}}`: F3
- `{{GROUP_NAME}}`: 소울메이트 (P015~P017)
- `{{PAGE_LIST}}`: P015 (대화 화면), P016 (운세 기반 대화), P017 (안전선 안내)
- `{{GROUP_SPECIFIC_DOCS}}`:
  - product-definition/scenario/soul-mate/SCENARIO.md (S-SM-1~5)
  - product-definition/models/persona/ai-partner.md
  - .claude/rules/data-flow.md §2 (위기 신호 alt 블록)
- `{{GROUP_SPECIFIC_SCENARIOS}}`:
  - S-SM-1~4: 일상/고민/감정/유대 대화 (sub-scenario 자동 분기는 백엔드가 응답으로 결정, UI는 표시만)
  - S-SM-5: 안전선 (가로채기) — 대화 중 위기 신호 응답 수신 시 P017 자동 전환
- `{{FILES_TO_CREATE}}`:
  - apps/web/src/pages/soulmate/SoulmatePage.vue (P015)
  - apps/web/src/pages/soulmate/FortuneChatPage.vue (P016)
  - apps/web/src/pages/soulmate/SafetyPage.vue (P017)
  - 페이지 전용 컴포넌트: MessageBubble.vue, MessageInput.vue, ConversationLog.vue, SafetyResourceCard.vue (1393 안내)
  - composables: useConversation.ts (메시지 전송, 응답 처리, mirrorSuggestion·scrollSuggestion 자동 처리), useFortuneBasedChat.ts (P016)
  - 위 파일들의 *.test.ts
- `{{GROUP_SPECIFIC_DOD}}`:
  - useSafetyIntercept (Phase 3a) 활용 — 위기 신호 응답 수신 시 자동으로 P017 라우팅
  - P017에서 ScrollPage/Mirror 자동 기록 X (안전 발화 영속화 금지)
  - mirrorSuggestion 응답 → useChangeNotification으로 토스트 (Phase 3a)
  - scrollSuggestion 응답 → 사용자 확정 후에만 scroll-service 호출 (자동 X)
  - 메시지 입력 시 자기 발화의 "저널에 옮기고 싶어" 키워드 인식 (S-JM-5 가교)
  - AI 톤 (존댓말/반말) 표시는 백엔드 응답 톤을 그대로 따름

---

## F4 — 저널

- `{{GROUP_ID}}`: F4
- `{{GROUP_NAME}}`: 저널 (P018~P022)
- `{{PAGE_LIST}}`: P018 (저널 목록), P019 (에디터), P020 (상세 열람), P021 (트리 탐색), P022 (AI 제안형 도구 에디터)
- `{{GROUP_SPECIFIC_DOCS}}`:
  - product-definition/scenario/journal-and-mirror/SCENARIO.md (S-JM-3, S-JM-4, S-JM-5, S-JM-6, S-JM-9)
  - product-definition/models/journal-and-mirror.md
- `{{GROUP_SPECIFIC_SCENARIOS}}`:
  - S-JM-3: 사용자 직접 진입 (P018 → P019)
  - S-JM-4: AI 권유로 진입 (P015 → P019)
  - S-JM-5: 사용자 옮기기 (P015 → P019, 자기 발화 씨앗 텍스트)
  - S-JM-6: AI 제안형 도구 (P015 → P022)
  - S-JM-9: 트리 탐색 (P018 → P021 → P020)
- `{{FILES_TO_CREATE}}`:
  - apps/web/src/pages/journal/JournalListPage.vue (P018)
  - apps/web/src/pages/journal/JournalEditorPage.vue (P019)
  - apps/web/src/pages/journal/JournalDetailPage.vue (P020)
  - apps/web/src/pages/journal/JournalTreePage.vue (P021)
  - apps/web/src/pages/journal/ToolEditorPage.vue (P022)
  - 페이지 전용 컴포넌트: JournalEditor.vue (텍스트/음성/사진 입력), TreeNodeView.vue, ToolPromptHeader.vue
  - composables: useJournalList.ts, useJournalEditor.ts (자동 저장), useJournalTree.ts, useJournalTool.ts (P022 도구별 동적 프롬프트)
  - 위 파일들의 *.test.ts
- `{{GROUP_SPECIFIC_DOD}}`:
  - P019/P020에서 AI 침묵: 화면에 AI 추천/요약/관련 페이지 위젯 0개
  - 자동 저장: 입력 변경 후 N초 debounce → PUT 호출
  - 감정 팔레트 6~8개 한정 (Phase 3a EmotionPalette 사용)
  - P020에서 본문 수정 가능, 감정 태그 수정 가능
  - P021 트리 노드 크기는 빈도·최근성 가중치 반영
  - P022 외형은 P019와 동일하지만 동적 프롬프트가 도구 본질에 맞춰 다름
  - P022 결과물도 저널 한 형태로 저장 (POST /journals, type=letter|self-compassion|values)
  - 트리 갱신 작업은 사용자에게 노출 X (백그라운드)

---

## F5 — 거울

- `{{GROUP_ID}}`: F5
- `{{GROUP_NAME}}`: 거울 (P023~P024)
- `{{PAGE_LIST}}`: P023 (거울 뷰), P024 (편집 화면)
- `{{GROUP_SPECIFIC_DOCS}}`:
  - product-definition/scenario/journal-and-mirror/SCENARIO.md (S-JM-7, S-JM-8)
  - product-definition/models/journal-and-mirror.md (4장 거울)
- `{{GROUP_SPECIFIC_SCENARIOS}}`:
  - S-JM-7: 사용자 직접 편집 (P023 → P024)
  - S-JM-8: AI 제안 (대화 중 추가 + 토스트)
- `{{FILES_TO_CREATE}}`:
  - apps/web/src/pages/mirror/MirrorViewPage.vue (P023)
  - apps/web/src/pages/mirror/MirrorEditPage.vue (P024)
  - 페이지 전용 컴포넌트: AreaBlurredCard.vue (흐릿한 영역의 환영 카피), AreaTagList.vue
  - composables: useMirror.ts (5영역 조회·편집)
  - 위 파일들의 *.test.ts
- `{{GROUP_SPECIFIC_DOD}}`:
  - 5영역: 호칭, 소중한사람들, 인생의장면, 마음의나침반, 요즘 (백엔드 enum과 동기)
  - P024에서 인생의 장면·마음의 나침반이 화면 상단·우선순위 높은 위치
  - "요즘"은 시간이 지나면 자동으로 흐려짐을 시각적으로 안내
  - 비어있는 영역은 흐릿한 거울 카피 ("이 영역은 아직 흐릿해요...")
  - 자동 저장 (변경 즉시 PUT)

---

## F6 — 운명의 서

- `{{GROUP_ID}}`: F6
- `{{GROUP_NAME}}`: 운명의 서 (P025~P028)
- `{{PAGE_LIST}}`: P025 (메인), P026 (챕터 목록), P027 (페이지 상세), P028 (소감·제안 사이클)
- `{{GROUP_SPECIFIC_DOCS}}`:
  - product-definition/scenario/scroll-of-destiny/SCENARIO.md (S-SD-2, S-SD-3, S-SD-4, S-SD-5)
  - product-definition/models/scroll-of-destiny.md
- `{{GROUP_SPECIFIC_SCENARIOS}}`:
  - S-SD-2: 새 페이지 작성 (대화에서 트리거, 사용자 확정 후 P027)
  - S-SD-3: 소감·제안 사이클 (P027 → P028)
  - S-SD-4: 변화 알림 (전역 토스트)
  - S-SD-5: 자발적 열람 (P025 → P026 → P027)
- `{{FILES_TO_CREATE}}`:
  - apps/web/src/pages/scroll/ScrollMainPage.vue (P025)
  - apps/web/src/pages/scroll/ChaptersPage.vue (P026)
  - apps/web/src/pages/scroll/PageDetailPage.vue (P027)
  - apps/web/src/pages/scroll/ReflectionPage.vue (P028)
  - 페이지 전용 컴포넌트: TimelineScroll.vue (위→아래 두루마리), ChapterTreeNav.vue, BranchPointSection.vue ("이 시점의 갈래")
  - composables: useScroll.ts, useScrollPage.ts, useReflectionCycle.ts
  - 위 파일들의 *.test.ts
- `{{GROUP_SPECIFIC_DOD}}`:
  - P027에서 본문 수정 UI 없음 (사용자 본문 수정 불가)
  - P027에서 소감·감정 태그만 남기기 가능 (페이지 단위 흔적)
  - P027 열람 완료 직후 P028 자동 진입 (S-SD-3.1)
  - P028의 3갈래 분기: 유지/변화/모호 — 모호 시 P015로 부드럽게 환원
  - P025 두루마리 위→아래 시간 흐름 (시간순 정렬)
  - P026 메인 챕터 → 서브 챕터 계층 탐색
  - 검색·필터: 최신순·테마별·키워드

---

## F7 — 설정

- `{{GROUP_ID}}`: F7
- `{{GROUP_NAME}}`: 설정 (P029~P034)
- `{{PAGE_LIST}}`: P029 (메인), P030 (알림), P031 (기본 정보 수정), P032 (AI 파트너 정보), P033 (메모리 관리), P034 (접근성·모션)
- `{{GROUP_SPECIFIC_DOCS}}`:
  - product-definition/scenario/journal-and-mirror/SCENARIO.md S-JM-2 (저널 알람 거부 학습)
  - product-definition/models/persona/ai-partner.md (파트너 정보)
  - product-definition/reference/user-learning-artifacts.md (메모리 관리)
- `{{GROUP_SPECIFIC_SCENARIOS}}`:
  - S-JM-2: 알림 거부 학습 (P030 토글)
  - 메모리 확인·삭제 (P033 — 메인 동선에는 비가시적 배치)
- `{{FILES_TO_CREATE}}`:
  - apps/web/src/pages/settings/SettingsPage.vue (P029)
  - apps/web/src/pages/settings/NotificationSettingsPage.vue (P030)
  - apps/web/src/pages/settings/BasicInfoEditPage.vue (P031)
  - apps/web/src/pages/settings/PartnerInfoPage.vue (P032)
  - apps/web/src/pages/settings/MemoryManagementPage.vue (P033)
  - apps/web/src/pages/settings/AccessibilityPage.vue (P034)
  - 페이지 전용 컴포넌트: SettingsItemRow.vue, ToggleControl.vue (form 위주)
  - composables: useNotificationSettings.ts, useBasicInfoEdit.ts, useMemoryManagement.ts, useAccessibility.ts
  - 위 파일들의 *.test.ts
- `{{GROUP_SPECIFIC_DOD}}`:
  - P031 기본 정보 수정 → fortune pre-generate 재트리거 (백엔드 처리, 프론트는 호출만)
  - P032 MVP에서 파트너 교체 불가 (UI에 교체 버튼 없음, 정보 표시만)
  - P033 메인 동선에는 비가시적 배치 (P029에서 직접 링크는 노출하되 강조 없음)
  - P034 모션 감소 모드 → CSS 변수 --duration-* 0으로 오버라이드
  - P034 폰트 스케일 → CSS 변수 --font-scale 적용
  - P030 거부 학습: "이 시간엔 보내지 마" 옵션 → 백엔드 PUT /notifications/settings 호출
