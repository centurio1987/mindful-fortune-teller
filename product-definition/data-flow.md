# 데이터 플로우

## 1. 온보딩 플로우 (first-contact)

앱 최초 설치부터 메인 화면 안착까지 수행되는 일회성 온보딩 흐름이다. 단계별 이탈·재개를 허용하며, 기본 정보가 미완인 경우 해당 단계부터 재개된다.

```mermaid
flowchart TD
    A([앱 최초 진입]) --> B{온보딩 완료 여부}
    B -- 완료 --> Z([메인 홈 P010])
    B -- 미완료 --> C{이전 이탈 단계?}

    C -- 없음/파트너 선택 전 --> D[AI 파트너 선택 P002\n5장 카드 스와이프]
    C -- 친밀도 질문 전 --> E
    C -- 기본정보 미완 --> G
    C -- 거울 이탈 --> Z

    D --> |파트너 ID 저장\nUserPartnerRelation 생성| E[친밀도 질문 P003\n존댓말 / 반말 기본값 결정]
    E --> |speechTonePreference 저장| F[첫 인사와 응답 P004]
    F --> |speechToneSwitched 조건부 갱신| G

    G[기본 정보 수집 P005\n생년월일·양력음력·성별·시간·이름]
    G --> |User 레코드 업데이트| H[거울 4영역 채우기 P006\n호칭·소중한 사람들·인생의 장면·마음의 나침반]

    H --> |수락 항목만 Mirror + MirrorTag 생성| I[만세력 엔진 첫 사주 계산]
    I --> |sajuData 생성\nDailyFortune 레코드 생성| J[첫 타로 카드 선택\nFortuneCard 조회]
    J --> |DailyFortune.tarotCardId 설정| K[AI 파트너 첫 사주·타로 결과 서술 P007\nfullContent 생성]

    K --> L[운명의 서 서두 챕터 생성 P008\nScrollOfDestiny + ScrollChapter prologue 생성]
    L --> |ScrollPage content 저장\nhasPrologueChapter = true| M[변화 알림 트리거\nFortuneNotification 생성]
    M --> N[소감·제안 사이클 P028\nuserReaction + userFeedback 수집]
    N --> |daily-context UserMemory 누적| O[저널·거울 사용법 안내 P009\n알림 권한 요청]
    O --> |User.onboardingCompleted = true| Z
```

---

## 2. 소울메이트 대화 플로우

사용자 발화의 결에 따라 일상 대화 → 고민 상담 → 감정 케어 → 유대 강화로 동적 전환되는 대화 엔진 흐름이다. 어느 갈래에서든 위기 신호가 감지되면 안전선이 가로채기로 발동한다.

```mermaid
sequenceDiagram
    actor 사용자
    participant 대화엔진 as 대화 엔진 (P015)
    participant 메모리 as UserMemory / JournalTree
    participant AI as AI 파트너 응답 생성
    participant 거울 as Mirror / MirrorTag
    participant 두루마리 as ScrollOfDestiny

    사용자->>대화엔진: 메시지 전송
    대화엔진->>메모리: 사용자 맥락 조회<br/>(최근 N일 저널, 키워드 트리,<br/>기본정보, 감정 이력)
    메모리-->>대화엔진: 맥락 데이터 반환

    대화엔진->>대화엔진: 발화 결 분류<br/>(일상/고민/감정/유대/위기)

    alt 위기 신호 감지
        대화엔진->>사용자: 안전선 안내 P017<br/>(전문 상담 자원 안내)
        Note over 대화엔진: ScrollPage/Mirror 자동 기록 금지
    else 일상·고민·감정·유대 대화
        대화엔진->>AI: 프롬프트 구성<br/>(맥락 + 친밀도 + 말투 + 시간대)
        AI->>AI: 메모리 인용 여부 결정<br/>(isMemoryQuote, quotedMemoryId)
        AI-->>대화엔진: 응답 생성 (0.6~1.2s 의도 지연)
        대화엔진->>사용자: AI 응답 전달<br/>(★ 인용 시 표시)
    end

    대화엔진->>메모리: 대화 내용 메모리 업데이트<br/>(UserMemory 누적)
    대화엔진->>대화엔진: UserPartnerRelation<br/>conversationCount +1<br/>lastInteractionAt 갱신

    opt 거울 단서 포착
        대화엔진->>사용자: 거울 추가 제안<br/>("이 표현, 거울에 두어도 될까요?")
        사용자-->>대화엔진: 수락 / 거절
        대화엔진->>거울: MirrorTag 생성<br/>(userConfirmed = true)
        거울-->>사용자: 토스트 알림<br/>("거울이 한 결 또렷해졌어요")
    end

    opt 두루마리 신호 임계치 도달
        대화엔진->>사용자: 새 챕터/페이지 제안<br/>("새로운 장으로 열어볼까?")
        사용자-->>대화엔진: 수락 / 다른 사건명 / 거절
        대화엔진->>두루마리: 위치 결정 + 페이지 생성<br/>ScrollPage content 저장
        두루마리-->>사용자: 변화 알림 트리거<br/>FortuneNotification 생성
    end
```

---

## 3. 일지 작성 플로우

사용자 직접 진입, AI 권유 진입, 사용자가 대화 일부를 옮기는 세 경로가 있다. 모든 경로에서 작성 완료 후 압축 정보 트리 갱신이 백그라운드로 수행된다.

```mermaid
flowchart TD
    A1([사용자 직접 진입 P018]) --> C
    A2([AI 권유 수락 P015]) --> C
    A3([사용자 대화 일부 옮기기 P015]) --> |사용자 본인 발화만 씨앗 텍스트로 삽입| C

    C[저널 에디터 P019\n동적 프롬프트 표시\nAI 침묵 유지]

    C --> D{입력 방식}
    D -- 텍스트 --> E[자유 서술 입력\n자동 저장]
    D -- 음성 --> F[음성 녹음\n텍스트 변환 저장\n해석 활용은 후속 과제]
    D -- 사진 --> G[사진 첨부\n해석 활용은 후속 과제]

    E & F & G --> H[감정 팔레트 선택 선택사항\n이모지+색 6~8개\n한 단어 첨부 옵션]
    H --> |JournalEmotionTag 생성| I[완료/나가기]

    I --> J[Journal 저장\nJournalEmotionTag 저장]
    J --> K[백그라운드 트리 갱신\nJournalTreeNode 키워드 추출\nfrequency + recencyWeight 업데이트\nJournalTreeEdge 동반 출현 갱신]

    K --> L{진입 경로}
    L -- 직접 진입 --> M([메인 홈 P010])
    L -- AI 권유 / 대화 옮기기 --> N([소울메이트 대화 복귀 P015\nAI는 내용 직접 인용 금지])

    K --> O{AI 거울 단서 포착?}
    O -- 예 --> P[다음 대화 시 거울 추가 제안 신호 누적\n즉시 제안 X]
    O -- 아니오 --> Q[신호 없음]
```

---

## 4. 오늘의 운세 플로우

만세력 엔진 기반 사주 계산 → 타로 카드 선택 → AI 파트너 톤으로 운세 서술 → 대화 연결로 이어지는 흐름이다.

```mermaid
flowchart TD
    A([메인 홈 P010 진입]) --> B{오늘 운세 이미 열람?}
    B -- 예 --> C[기존 DailyFortune 표시\n헤드라인 한 줄만]
    B -- 아니오 --> D{DailyFortune 생성됨?}

    D -- 아니오 --> E[만세력 엔진 사주 계산\nUser 기본정보 조회\nbirth date/time/gender 입력]
    E --> F[일주·격국·용신 계산\nsajuData JSON 생성]
    F --> G[타로 카드 선택\nFortuneCard 22장 중 오늘 카드 결정]
    G --> H[AI 파트너 운세 서술 생성\n조심·집중·예방 행동 프레임\nfullContent 저장]
    H --> |DailyFortune 레코드 생성\nviewed = false| I

    D -- 예 --> I[운세 카드 표시 P010\n헤드라인 한 줄만 노출]

    I --> J{사용자가 카드 탭?}
    J -- 아니오 --> K([대기 상태])
    J -- 예 --> L[운세 전문 펼침 P012\nDailyFortune.viewed = true\nviewedAt 기록]

    L --> M[AI 파트너 대화 제안 표시\n운세 키워드 기반 질문]
    M --> N{사용자 응답?}
    N -- 카드 닫기 이탈 --> O([메인 홈 복귀])
    N -- 응답 또는 이야기하기 탭 --> P[운세 기반 대화 진입 P016\nConversation 생성\nconversationType = fortune_based\nMessage.linkedFortuneId 설정]

    P --> Q[소울메이트 대화 플로우로 가교\n고민 상담 / 감정 케어 자연 전환]
    Q --> R{반복 주제 또는\n결정적 어휘 누적?}
    R -- 예 --> S[두루마리 새 페이지 신호 누적]
    R -- 아니오 --> T([대화 종료])
```

---

## 5. 두루마리 업데이트 플로우

누적된 대화·저널·감정 기록에서 의미 있는 인생 사건이 포착되었을 때 AI 제안 + 사용자 확정 하이브리드 방식으로 두루마리 새 페이지를 생성하는 흐름이다.

```mermaid
sequenceDiagram
    actor 사용자
    participant 대화엔진 as 대화 엔진 / 감지 시스템
    participant 두루마리 as ScrollOfDestiny / ScrollChapter / ScrollPage
    participant 알림 as FortuneNotification
    participant 소감 as 소감·제안 사이클 P028

    Note over 대화엔진: 트리거 조건 감지<br/>반복 언급 주제 / 결정적 어휘 /<br/>감정 진폭 변화 / 사용자 직접 요청

    대화엔진->>사용자: 새 페이지 제안<br/>"최근 '이직'이 자주 보이는데,<br/>새로운 장으로 열어볼까?"

    사용자-->>대화엔진: 수락 / 다른 사건명 제안 / 거절

    alt 거절
        대화엔진->>사용자: 일상 대화 복귀
    else 수락 또는 다른 사건명 제안
        대화엔진->>두루마리: 위치 결정
        Note over 두루마리: 기존 메인 챕터의 기존 테마<br/>→ 해당 서브 챕터에 페이지 추가<br/><br/>기존 메인 챕터의 새 테마<br/>→ 새 ScrollChapter sub 생성<br/><br/>새 인생 사건<br/>→ 새 ScrollChapter main 생성

        두루마리->>두루마리: AI 파트너 산문 본문 생성<br/>ScrollPage.content 저장<br/>branchingSection 작성<br/>"이 시점의 갈래"

        두루마리->>알림: FortuneNotification 생성<br/>type = scroll_new_page<br/>isPersistent = true (헤더 인디케이터)<br/>isRead = false

        두루마리->>사용자: 헤더 책 아이콘 펄스 + dot 활성화 (persistent)
        두루마리->>사용자: 토스트 슬라이드인<br/>"새로운 운명이 기록되었어"<br/>5-7초 후 자동 소멸 (one-time)

        사용자-->>두루마리: 인디케이터 / 토스트 탭 (선택)

        두루마리->>사용자: ScrollPage 상세 진입 P027
        두루마리->>알림: FortuneNotification.isRead = true<br/>isPersistent 인디케이터 해제

        두루마리->>소감: 소감·제안 사이클 자동 진입

        소감->>사용자: 소감 질문<br/>"읽고 나니 어때?"
        사용자-->>소감: "지금 이대로 좋다" / "변화하고 싶다" / 침묵

        alt "지금 이대로 좋다"
            소감->>사용자: 현재 상태 유지를 위한<br/>작은 행동 옵션 제안
        else "변화하고 싶다"
            소감->>사용자: 갈래 탐색 + 다음 한 걸음 옵션 제안
        else 침묵
            소감->>사용자: 압박 없이 다음 대화로
        end

        소감->>대화엔진: userReaction + userFeedback 저장<br/>UserMemory daily-context 누적<br/>다음 페이지 생성의 재료
    end
```
