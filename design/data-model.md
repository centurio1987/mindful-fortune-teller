# 데이터 모델

## ERD (Entity-Relationship Diagram)

```mermaid
erDiagram
    User {
        string id PK
        string name
        string birthDate
        string birthCalendarType "양력/음력"
        string birthTime "HH:mm, null 허용"
        boolean birthTimeUnknown
        string gender
        string selectedPartnerId FK
        boolean onboardingCompleted
        string onboardingStep "partner_select/intimacy/basic_info/mirror/completed"
        string speechTonePreference "formal/casual"
        boolean speechToneUserInitiated
        timestamp createdAt
        timestamp updatedAt
    }

    AIPartner {
        string id PK
        string name "아라/루아/세나/오로/나이"
        string nameEn
        string description
        string illustrationUrl
        string personalityTone
    }

    UserPartnerRelation {
        string id PK
        string userId FK
        string partnerId FK
        int intimacyScore
        int conversationCount
        string currentSpeechTone "formal/casual"
        boolean speechToneSwitched
        timestamp firstContactAt
        timestamp lastInteractionAt
    }

    UserMemory {
        string id PK
        string userId FK
        string memoryType "basic_info/daily_context/growth_narrative"
        string category "nickname/important_people/life_scene/compass/nowadays"
        string content
        string sourceType "conversation/journal/user_direct"
        string sourceId
        boolean userConfirmed
        timestamp recordedAt
        timestamp expiresAt "요즘 영역 자동 흐려짐용"
    }

    Journal {
        string id PK
        string userId FK
        string toolType "journal/letter/self_compassion/value_clarification"
        string content
        string voiceUrl "음성 입력시"
        string photoUrl "사진 입력시"
        string dynamicPromptUsed
        boolean aiReferenceEnabled
        timestamp createdAt
        timestamp updatedAt
    }

    JournalEmotionTag {
        string id PK
        string journalId FK
        string emotion "happy/sad/angry/fearful/calm/lethargic/love"
        string colorCode
        string emoji
        string customWord "선택적 한 단어 첨부"
        timestamp taggedAt
    }

    JournalTreeNode {
        string id PK
        string userId FK
        string keyword
        int frequency
        float recencyWeight
        timestamp lastSeenAt
        timestamp updatedAt
    }

    JournalTreeEdge {
        string id PK
        string fromNodeId FK
        string toNodeId FK
        int coOccurrenceCount
    }

    Mirror {
        string id PK
        string userId FK
        string nickname "호칭 영역 (단일 값이므로 직접 속성)"
        string selfIntroduction "한 줄 자기소개 선택"
        float clarityScore "0.0~1.0, 거울 또렷함 수준"
        timestamp createdAt
        timestamp updatedAt
    }

    MirrorTag {
        string id PK
        string mirrorId FK
        string area "important_people/life_scene/compass/nowadays"
        string content
        string sourceType "user_direct/ai_suggestion/value_clarification"
        boolean isActive
        boolean userConfirmed "AI 제안 수락 여부"
        timestamp clarityDecayAt "요즘 영역: 자동 흐려짐 기준시각"
        timestamp createdAt
        timestamp updatedAt
    }

    Conversation {
        string id PK
        string userId FK
        string partnerId FK
        string conversationType "daily_chat/worry_consult/emotion_care/bonding/fortune_based"
        string status "active/ended"
        timestamp startedAt
        timestamp endedAt
    }

    Message {
        string id PK
        string conversationId FK
        string role "user/ai"
        string content
        boolean isMemoryQuote "AI 메모리 인용 여부"
        string quotedMemoryId FK "인용된 메모리 ID"
        string linkedFortuneId FK "운세 기반 대화시 연결 운세"
        timestamp sentAt
    }

    DailyFortune {
        string id PK
        string userId FK
        string partnerId FK
        string fortuneType "daily/monthly/yearly"
        string period "YYYY-MM-DD / YYYY-MM / YYYY"
        string sajuData "만세력 계산 결과 JSON"
        string tarotCardId FK
        string headlineText "한 줄 키워드"
        string fullContent "AI 파트너 톤으로 작성된 전문"
        string actionFrameCareful
        string actionFrameFocus
        string actionFramePrevent
        boolean viewed
        timestamp generatedAt
        timestamp viewedAt
    }

    FortuneCard {
        string id PK
        string cardName
        string cardNameEn
        string arcanaType "major"
        int arcanaNumber "0~21"
        string illustrationUrl
        string keywords
        string uprightMeaning
        string reversedMeaning
    }

    ScrollOfDestiny {
        string id PK
        string userId FK
        string partnerId FK
        boolean hasPrologueChapter
        timestamp createdAt
        timestamp updatedAt
    }

    ScrollChapter {
        string id PK
        string scrollId FK
        string parentChapterId FK "서브 챕터의 경우 부모 메인 챕터 ID"
        string chapterType "prologue/main/sub"
        string title
        string theme "love/career/family/self/etc"
        int chapterOrder
        timestamp createdAt
    }

    ScrollPage {
        string id PK
        string chapterId FK
        string content "AI 파트너 산문 본문 (수정 불가)"
        string branchingSection "이 시점의 갈래 텍스트"
        string userReaction "accept/want_change/silent"
        string userFeedback "소감 텍스트"
        string userEmotion "소감용 감정 태그 (저널 팔레트와 동일 값)"
        string sourceConversationId FK "생성 트리거 대화"
        boolean notificationSent
        timestamp createdAt
        timestamp readAt
    }

    FortuneNotification {
        string id PK
        string userId FK
        string notificationType "scroll_new_page/scroll_new_chapter/monthly_fortune/yearly_fortune/journal_reminder"
        string referenceId "관련 리소스 ID"
        boolean isRead
        boolean isPersistent
        timestamp triggeredAt
        timestamp readAt
        timestamp expiresAt
    }

    User ||--|| UserPartnerRelation : "선택한 파트너"
    AIPartner ||--o{ UserPartnerRelation : "사용자가 선택"
    User ||--o{ UserMemory : "보유한 메모리"
    User ||--|| Mirror : "보유"
    Mirror ||--o{ MirrorTag : "구성요소"
    User ||--o{ Journal : "작성"
    Journal ||--o{ JournalEmotionTag : "감정 태그"
    Journal }o--o{ JournalTreeNode : "키워드 인덱스"
    User ||--o{ JournalTreeNode : "트리 노드"
    JournalTreeNode ||--o{ JournalTreeEdge : "from"
    JournalTreeNode ||--o{ JournalTreeEdge : "to"
    User ||--o{ Conversation : "참여"
    AIPartner ||--o{ Conversation : "참여"
    Conversation ||--o{ Message : "포함"
    Message }o--o| UserMemory : "인용"
    Message }o--o| DailyFortune : "연결"
    User ||--o{ DailyFortune : "받은 운세"
    AIPartner ||--o{ DailyFortune : "생성"
    DailyFortune }o--o| FortuneCard : "타로 카드"
    User ||--|| ScrollOfDestiny : "보유"
    AIPartner ||--o{ ScrollOfDestiny : "저자"
    ScrollOfDestiny ||--o{ ScrollChapter : "챕터 포함"
    ScrollChapter ||--o{ ScrollChapter : "서브 챕터"
    ScrollChapter ||--o{ ScrollPage : "페이지 포함"
    ScrollPage }o--o| Conversation : "생성 트리거 대화"
    User ||--o{ FortuneNotification : "수신"
```

## 엔티티 설명

### User
앱 사용자의 기본 계정 및 개인 정보를 담는 핵심 엔티티. 온보딩에서 수집하는 생년월일(양력/음력), 성별, 태어난 시간은 만세력 엔진 계산의 전제 조건이다. `birthTimeUnknown` 플래그로 시간 모름 상태를 허용한다. `onboardingStep`은 단계별 이탈·재개 정책을 지원하기 위한 현재 온보딩 진행 단계이며, 완료 시 `completed`로 설정된다. `speechTonePreference`는 AI 파트너와의 말투 기본값(존댓말/반말)이며, 실제 전환은 `UserPartnerRelation`에서 관리한다.

### AIPartner
5인의 AI 파트너 퍼소나(아라/루아/세나/오로/나이) 정의 테이블. 앱 전역에서 공유되는 정적 데이터이며, 각 파트너의 이름·일러스트·성격 톤을 저장한다.

### UserPartnerRelation
사용자와 AI 파트너 간의 관계 진화 상태를 추적한다. `intimacyScore`와 `conversationCount`는 디자인 컨셉의 "5채널 진화" 로직(광원 온도, 별 입자 밀도, 캐릭터 글로우, 메모리 인용 빈도, 첫인사 카피)의 입력값이다. `speechToneSwitched`는 사용자가 반말을 먼저 사용한 순간부터 true로 변경된다.

### UserMemory
AI가 대화·저널·사용자 직접 입력에서 학습한 개인 맥락 메모리. `memoryType`으로 고정 정보(기본 정보), 일별 누적(daily_context), 자아 변화 흐름(growth_narrative)을 구분한다. `category`는 거울 5영역(호칭/소중한 사람들/인생의 장면/마음의 나침반/요즘)과 매핑된다. `userConfirmed`는 AI 제안에 사용자가 수락했는지 여부다. `expiresAt`은 "요즘" 영역의 자동 흐려짐 처리에 사용된다.

### Journal
사용자가 작성한 일지 엔트리. 텍스트 외에 음성·사진 입력을 허용한다(URL 저장). `toolType`으로 일반 저널과 숨은 도구(편지/자기자비 편지/가치 명료화)를 구분하되, 저널 목록에서는 아이콘으로만 식별하고 폴더를 분리하지 않는다. `aiReferenceEnabled`는 AI가 해당 저널을 추론 맥락으로 활용할 수 있는지 제어한다(향후 "잊기 토글" 기능 대비).

### JournalEmotionTag
저널 한 편에 부착되는 감정 태그. 이모지+색 팔레트(6~8개 한정)와 선택적 한 단어 첨부로 구성된다. `ScrollPage`의 소감 태그와 동일한 팔레트를 공유한다.

### JournalTreeNode / JournalTreeEdge
저널 압축 정보 트리를 구성하는 노드와 간선. 노드는 키워드 단위이며 `frequency`와 `recencyWeight`로 중요도가 결정된다. `Journal`과 `JournalTreeNode` 간의 N:M 관계로 각 저널이 어떤 키워드 노드와 연결되는지 추적한다. AI의 추론적 저널 활용 시 키워드 매칭 + 최근 가중치 검색의 기반이 된다.

### Mirror
사용자의 자아상 스냅샷. 거울 5영역 중 "호칭"은 단일 값이므로 `Mirror.nickname`에 직접 저장하고, 나머지 4영역(소중한 사람들/인생의 장면/마음의 나침반/요즘)은 복수 항목이 가능하므로 `MirrorTag`로 분리 저장한다. `clarityScore`로 전체 또렷함 수준을 표현하며, 태그가 추가될수록 점수가 올라간다.

### MirrorTag
거울 4영역(소중한 사람들/인생의 장면/마음의 나침반/요즘)의 개별 항목. `sourceType`으로 사용자 직접 입력, AI 제안 수락, 가치 명료화 결과물을 구분한다. `userConfirmed`는 AI 제안 항목의 수락 여부이며, 사용자 직접 입력 시에는 자동으로 true다. `clarityDecayAt`은 "요즘" 영역의 자동 흐려짐 기준 시각이다.

### Conversation
사용자와 AI 파트너 간의 대화 세션. `conversationType`으로 일상 대화/고민 상담/감정 케어/유대 강화/운세 기반 대화를 구분하며, 시나리오 전환 시 타입이 업데이트된다.

### Message
대화의 개별 발화 단위. `isMemoryQuote`와 `quotedMemoryId`로 AI가 과거 맥락을 ★ 인용한 메시지를 식별한다. `linkedFortuneId`는 운세 기반 대화에서 어느 운세를 출발점으로 삼았는지 추적한다.

### DailyFortune
만세력 엔진이 계산한 일/월/연 운세. `sajuData`에 사주 계산 원시 데이터를 JSON으로 보관하고, `fullContent`에 AI 파트너 톤으로 가공된 전문을 저장한다. `actionFrameCareful/Focus/Prevent`는 "조심·집중·예방" 행동 프레임 세 축이다. `viewed` 플래그로 하루 1회 열람 제한을 관리한다.

### FortuneCard
타로 메이저 아르카나 22장 정의 테이블. V1에서는 메이저 아르카나만 사용하며 자체 동양 재해석 일러스트 URL을 저장한다.

### ScrollOfDestiny
사용자별 운명의 서 루트 엔티티. 서두 챕터 생성 여부(`hasPrologueChapter`)로 온보딩 완료 상태를 간접 확인한다.

### ScrollChapter
운명의 서의 챕터 계층(서두/메인/서브). `parentChapterId` 자기 참조로 메인→서브 챕터 계층을 표현한다. `theme`은 서브 챕터의 테마 분류(연애/진로/가족/자기 등)에 사용된다.

### ScrollPage
AI 파트너가 작성한 운명의 서 개별 페이지. `content`에 산문 본문, `branchingSection`에 "이 시점의 갈래" 텍스트를 분리 저장한다. `userReaction`과 `userFeedback`은 소감·제안 사이클에서 수집되며 다음 페이지 생성의 재료가 된다. `userEmotion`은 소감 입력 시 함께 선택하는 감정 태그로, 저널과 별도 테이블을 두지 않고 동일 팔레트 값을 직접 저장한다. `sourceConversationId`는 어떤 대화가 이 페이지 생성을 트리거했는지 추적한다. 본문(`content`)은 수정 불가 원칙이며 API 레벨에서 수정 엔드포인트를 제공하지 않는다.

### FortuneNotification
운명의 서 변화 알림, 운세 알림, 저널 알람 등 모든 알림을 통합 관리한다. `isPersistent`로 헤더 상시 인디케이터(persistent)와 일회성 토스트(one-time)를 구분한다.

---

# 개정 (Revisions)

## User.mirrorOnboardingVisited.v1 — 2026-05-10
> 기반: `User` 엔티티 (본문 §엔티티 설명 — `User`)
> 사유: `product-definition/scenario/first-contact/SCENARIO.md` §이탈·재개 정책 line 58·96이
>      "거울 4영역(P006)에서 이탈한 경우 → 다음 진입 시 더 묻지 않고 메인 화면으로 안착"을
>      명시하지만 기존 `User.onboardingStep` 상태 머신만으로는 "거울 단계를 한 번이라도 거쳤는가"를
>      구분할 수 없어 시나리오 정합이 깨졌다. 거울 진입 이력을 별도 컬럼으로 보존한다.
> 영향: `User` 테이블 스키마, `packages/shared/types/user.ts`, `apps/server/repositories/user-repo.ts`,
>      `apps/server/services/user-service.ts` (markMirrorOnboardingVisited),
>      `apps/server/routes/users.ts` (POST /users/me/onboarding/mirror-visited),
>      `apps/web/src/composables/useOnboardingFlow.ts` (재개 분기), Splash·Register 라우터 가드.
> 컨펌: 2026-05-10 사용자

**추가 컬럼**

| 컬럼 | 타입 | 기본 | 의미 |
|---|---|---|---|
| `mirrorOnboardingVisited` | INTEGER (0/1) | 0 | 사용자가 P006(거울 4영역) 단계를 한 번이라도 거쳤는가. 스킵·일부 입력·전부 입력 어느 쪽이든 페이지를 떠나는 시점에 1로 마킹. 한 번 1이 되면 되돌아가지 않는다. |

**전이 의미**

- `onboardingStep === "mirror"` AND `mirrorOnboardingVisited === false` → 다음 진입 시 P006(거울 4영역)으로 재개.
- `onboardingStep === "mirror"` AND `mirrorOnboardingVisited === true` → 다음 진입 시 메인(P010)으로 안착. 이후 이탈한 거울 영역은 [소울메이트](../product-definition/scenario/soul-mate/SCENARIO.md) 등 다른 시나리오에서 자연 누적.
- `onboardingStep === "completed"` → P008 서두 챕터 작성 직후 진입하는 종착 상태. 첫만남 종료.

**API 신설**

`POST /api/v1/users/me/onboarding/mirror-visited` — `mirrorOnboardingVisited`를 1로 마킹. 멱등.
