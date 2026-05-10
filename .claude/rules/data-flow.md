---
paths:
  - "apps/web/src/pages/**"
  - "apps/web/src/composables/**"
  - "apps/web/src/router/**"
  - "apps/server/services/**"
  - "apps/server/prompts/**"
---

# 플로우 구현 트리거: data-flow.md 시퀀스 확인

페이지·composable·서비스·프롬프트에서 새 플로우(또는 기존 플로우의 분기)를 구현하기 전에
[`design/data-flow.md`](../../design/data-flow.md)의 해당 시퀀스를 읽고 진입 조건·상태 전이·트리거 시점을 확인한다.

## 핵심 플로우 위치

| 플로우 | 시퀀스 | 주 책임 위치 |
|---|---|---|
| 온보딩 (first-contact) | §1 | `OnboardingPage.vue`, `auth-service`, `fortune-service` |
| 소울메이트 대화 | §2 | `useConversation`, `conversation-service`, `prompts/conversation.ts` |
| 운세 pre-generate | §3 또는 architecture §8 | `fortune-service`, `prompts/daily-fortune.ts` |
| 거울 단서 포착 | §2 opt 블록 | `mirror-service`, `conversation-service` |
| 두루마리 챕터 생성 | §2 opt 블록 | `scroll-service`, `prompts/scroll-page.ts` |
| 위기 신호 (안전선) | §2 alt 블록 | `conversation-service` 우선 차단 분기 |

## 항상 우선되는 강제 룰

- **위기 신호 alt 블록** (data-flow.md §2): 위기 신호 감지 시 `ScrollPage`/`Mirror` 자동 기록 금지.
  안전선 안내(P017) 외 다른 사이드이펙트를 만들지 않는다.
- **운세 pre-generate 정책**: 기본 정보 저장 직후 + 자정 이후 첫 요청 전 백그라운드 생성.
  `GET /fortune/today`가 Claude API를 동기 호출하면 안 된다.
- **거울/두루마리 트리거**: 별도 감지 서비스 없음. 대화 응답 파싱(`mirrorSuggestion`,
  `scrollSuggestion`)으로만 트리거한다.

## composable·service 패턴

`composables/`는 Pinia 스토어를 조합해 화면 단위 로직을 제공한다.
컴포넌트는 composable을 통해서만 스토어에 접근한다 (스토어 직접 호출 금지).

`services/`는 비즈니스 규칙·트랜잭션 조립만 담당. SQL 직접 작성 금지(repositories 경유),
HTTP 응답 직접 반환 금지(routes에서 처리).
