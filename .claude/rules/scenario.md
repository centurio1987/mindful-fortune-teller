---
paths:
  - "apps/web/src/pages/**"
  - "apps/web/src/composables/**"
  - "apps/web/src/components/**"
  - "apps/web/src/router/**"
  - "apps/web/src/copy/**"
---

# 시나리오 트리거: product-definition/scenario 일치 필수

페이지·composable·컴포넌트·라우터·카피에서 사용자 흐름(진입점·상태 전이·분기·출구)을
구현하거나 고치기 전에 반드시 해당 영역의
[`product-definition/scenario/<area>/SCENARIO.md`](../../product-definition/scenario/SCENARIO.md)
의 시나리오 ID를 찾아 *조건 / 진입점 / 흐름 / 출구·전환* 4블록을 확인한다.

시나리오 문서가 권위. UI 인터랙션·페이지 전환·AI 제안 카피 결은 시나리오에서 인용해 쓰며,
파일에 없는 동작을 임의로 추가하지 않는다.

## 항상 우선되는 강제 룰

- **시나리오 ID 추적성**: 페이지/composable에서 새 분기를 추가할 때, 기준이 된 시나리오 ID
  (`S-FC`, `S-DF-1`, `S-SM-3`, `S-JM-6`, `S-SD-2` 등)를 코드 주석 또는 PR 설명에 명시한다.
  시나리오에 없는 분기는 [self-improvement §2 단계 2 명세 진단](./self-improvement.md)으로 처리.
- **거부·스킵·이탈 정책 보존**: 모든 시나리오는 *권유*이며 강제력이 없다. 모달 차단·필수 입력·
  스킵 불가 분기는 시나리오 문서가 명시적으로 *필수*라고 적은 단계에만 허용한다 (예:
  first-contact 1·2·4 단계의 "필수" 표시).
- **AI 침묵 영역 보호**: 저널 작성 화면(`P019`)·저널 도구 에디터(`P022`)·저널 열람(`P020`)·
  저널 트리 탐색(`P021`) 안에서는 AI 의견·요약·자동 채움을 절대 노출하지 않는다
  ([저널과 거울 모델 3.5](../../product-definition/models/journal-and-mirror.md), `S-JM-3·5·9`).
- **위기 신호 가로채기 우선**: 소울메이트 어느 sub-scenario에서든 위기 신호 감지 즉시 `S-SM-5`
  (`P017`)로 가로채기. 이 흐름에서는 거울·운명의 서 자동 기록 금지
  ([data-flow.md §2 alt 블록](./data-flow.md)과 동일).
- **운명의 서 본문 수정 금지**: `P027` 페이지 상세에서 사용자는 *소감·감정 태그* 외의 본문 수정
  인터랙션을 가지지 않는다 (`S-SM-4`·운명의 서 모델). 흔적은 페이지 단위로만.
- **거울 채움은 AI 제안 + 사용자 확정**: `S-JM-8`이 정의한 *수락 / 다른 표현 / 거절·스킵* 3분기
  를 반드시 구현. 같은 단서로 반복 제안하지 않는다.

## 시나리오 ↔ 페이지 ↔ 주 책임 위치 매핑

페이지 ID(P001~P034)는 [`design/IA.md`](../../design/IA.md) 표를 정본으로 한다.

| 시나리오 영역 | 시나리오 ID | 주 페이지 | 주 책임 위치 |
|---|---|---|---|
| [첫만남](../../product-definition/scenario/first-contact/SCENARIO.md) | S-FC | P001~P009 | `OnboardingPage.vue` 및 `/onboarding/*` 하위 페이지, `useOnboarding`, `auth-service` |
| [데일리 운세](../../product-definition/scenario/daily-fortune/SCENARIO.md) | S-DF-1·2·3 | P010~P014, P016 | `TodayPage.vue`(P010), `FortunePage.vue`(P011~P014), `useTodayFortune`, `fortune-service` |
| [소울메이트](../../product-definition/scenario/soul-mate/SCENARIO.md) | S-SM-1·2·3·4·5 | P015·P016·P017 | `SoulmateChat.vue`(P015), `useConversation`, `conversation-service`, `prompts/conversation.ts` |
| [저널과 거울](../../product-definition/scenario/journal-and-mirror/SCENARIO.md) | S-JM-1~9 | P006, P018~P024, P030 | `JournalPage.vue`(P018), 에디터(P019/P022), 트리(P021), `MirrorPage.vue`(P023/P024), `useJournal`, `useMirror` |
| [운명의 서](../../product-definition/scenario/scroll-of-destiny/SCENARIO.md) | S-SD-1·2·3·4·5 | P008, P025~P028 | `ScrollPage.vue`(P025), 챕터/페이지(P026/P027), 소감 사이클(P028), `useScroll`, `scroll-service` |

위임·가교 호출은 시나리오 안에 명시된 화살표 표기(`[P012 → P016]`, `→ 새 페이지 작성 시나리오`)
를 그대로 라우팅·이벤트로 옮긴다.

## 작업 시 반드시 확인할 섹션

| 작업 | 확인할 시나리오 블록 |
|---|---|
| 새 페이지 골격 추가 | 해당 영역 SCENARIO.md의 *조건* + *진입점* + *흐름* |
| 페이지 간 전환 추가 | 해당 시나리오의 *출구·전환* + IA.md 네비게이션 구조 |
| AI 파트너 발화·권유 카피 작성 | 시나리오 본문의 발화 예시(*"…"* 인용 부분) |
| 거울/저널/두루마리 자동 트리거 | `S-JM-2·8`, `S-SD-2·4`, `data-flow.md §2 opt 블록` |
| 위기 신호 분기 | `S-SM-5` + `data-flow.md §2 alt 블록` |
| 거부·스킵·이탈 처리 | 각 시나리오의 *조건* 및 *분기 표* (반응 → 처리 컬럼) |

## 컨셉 모델과의 정합

시나리오는 [`product-definition/models/`](../../product-definition/models/)의 컨셉 모델
(저널과 거울 / 운명의 서 / AI 파트너 / 사용자 / 기본 정보)을 흐름으로 풀어낸 것이다.
시나리오와 모델이 충돌하면 모델이 상위 권위. 모델 갱신이 필요하면 [self-improvement §3
Additive Versioning](./self-improvement.md)으로 처리한다.

## 변경 영향 범위 체크

시나리오 흐름이 바뀌었거나 새 sub-scenario가 추가됐을 때는 **항상** 다음을 같이 본다:

- UI: `apps/web/src/pages/<area>/`, `apps/web/src/components/`, `apps/web/src/copy/ko.ts`
- 화면 단위 로직: `apps/web/src/composables/`
- 라우팅: `apps/web/src/router/`
- 백엔드 동조 필요 시: `apps/server/services/`, `apps/server/prompts/`
  (특히 `conversation.ts`·`mirror-suggestion.ts`·`scroll-page.ts`의 응답 스키마와 시나리오의
  *AI 파트너 발화 결*이 일치해야 한다)

시나리오만 바꾸고 한쪽을 빼먹으면 *AI는 거울 단서를 포착했는데 UI가 토스트를 안 띄움* 같은
조용한 회귀가 발생한다.
