# API 명세서

## 기본 정보

- Base URL: `/api/v1`
- 인증: Bearer Token (JWT)
- Content-Type: `application/json`
- 모든 응답은 아래 공통 형식을 따른다.

```json
{
  "success": true,
  "data": { ... },
  "error": null
}
```

오류 응답:
```json
{
  "success": false,
  "data": null,
  "error": {
    "code": "ERROR_CODE",
    "message": "사람이 읽을 수 있는 설명"
  }
}
```

---

## 엔드포인트 목록

### 인증 (auth)

| 메서드 | 경로 | 설명 |
|--------|------|------|
| POST | `/auth/register` | 회원가입 (이메일 + 비밀번호) |
| POST | `/auth/login` | 로그인 |
| POST | `/auth/refresh` | 액세스 토큰 갱신 |
| POST | `/auth/logout` | 로그아웃 (리프레시 토큰 무효화) |
| DELETE | `/auth/account` | 회원 탈퇴 및 데이터 삭제 |

### 사용자 (users)

| 메서드 | 경로 | 설명 |
|--------|------|------|
| GET | `/users/me` | 내 프로필 조회 |
| PATCH | `/users/me/basic-info` | 기본 정보 수정 (생년월일·성별·시간·이름) |
| GET | `/users/me/onboarding-status` | 온보딩 단계 상태 조회 |
| PATCH | `/users/me/onboarding-status` | 온보딩 단계 진행 상태 업데이트 |

### AI 파트너 (partners)

| 메서드 | 경로 | 설명 |
|--------|------|------|
| GET | `/partners` | AI 파트너 목록 조회 (5인) |
| GET | `/partners/:partnerId` | AI 파트너 상세 조회 |
| POST | `/partners/:partnerId/select` | AI 파트너 선택 (온보딩) |
| GET | `/partners/me` | 내가 선택한 AI 파트너 및 관계 상태 조회 |
| PATCH | `/partners/me/speech-tone` | 말투 설정 업데이트 |

### 소울메이트·대화 (conversations)

| 메서드 | 경로 | 설명 |
|--------|------|------|
| GET | `/conversations` | 대화 목록 조회 |
| POST | `/conversations` | 새 대화 세션 시작 |
| GET | `/conversations/:conversationId` | 대화 상세 조회 |
| PATCH | `/conversations/:conversationId` | 대화 상태 업데이트 (종료 등) |
| GET | `/conversations/:conversationId/messages` | 메시지 목록 조회 (페이지네이션) |
| POST | `/conversations/:conversationId/messages` | 메시지 전송 및 AI 응답 요청 |
| GET | `/conversations/:conversationId/messages/:messageId` | 단일 메시지 조회 |

### 일지 (journals)

| 메서드 | 경로 | 설명 |
|--------|------|------|
| GET | `/journals` | 일지 목록 조회 (날짜순, 필터 지원) |
| POST | `/journals` | 새 일지 작성 |
| GET | `/journals/:journalId` | 일지 상세 조회 |
| PATCH | `/journals/:journalId` | 일지 수정 |
| DELETE | `/journals/:journalId` | 일지 삭제 |
| POST | `/journals/:journalId/emotion-tags` | 감정 태그 추가/수정 |
| GET | `/journals/tree` | 키워드 트리 조회 |
| GET | `/journals/tree/nodes/:nodeId` | 특정 키워드 노드의 관련 일지 목록 |
| GET | `/journals/prompt` | 동적 프롬프트 생성 |

### 거울 (mirror)

| 메서드 | 경로 | 설명 |
|--------|------|------|
| GET | `/mirror` | 거울 전체 조회 (5영역 + 또렷함 점수) |
| GET | `/mirror/tags` | 거울 태그 목록 조회 (영역별 필터 지원) |
| POST | `/mirror/tags` | 거울 태그 직접 추가 |
| PATCH | `/mirror/tags/:tagId` | 거울 태그 수정 |
| DELETE | `/mirror/tags/:tagId` | 거울 태그 삭제 |
| POST | `/mirror/tags/:tagId/confirm` | AI 제안 태그 수락 처리 |

### 운세 (fortune)

| 메서드 | 경로 | 설명 |
|--------|------|------|
| GET | `/fortune/today` | 오늘의 운세 조회 (없으면 생성) |
| GET | `/fortune/monthly` | 이번 달 운세 조회 (없으면 생성) |
| GET | `/fortune/yearly` | 올해 운세 조회 (없으면 생성) |
| POST | `/fortune/today/view` | 오늘의 운세 열람 처리 (viewed = true) |
| GET | `/fortune/cards` | 타로 카드 22장 목록 조회 |
| GET | `/fortune/cards/:cardId` | 타로 카드 상세 조회 |

### 운명의 두루마리 (scroll)

| 메서드 | 경로 | 설명 |
|--------|------|------|
| GET | `/scroll` | 운명의 서 루트 조회 |
| GET | `/scroll/chapters` | 챕터 목록 조회 (계층 포함) |
| GET | `/scroll/chapters/:chapterId` | 챕터 상세 조회 |
| GET | `/scroll/chapters/:chapterId/pages` | 챕터 내 페이지 목록 |
| GET | `/scroll/pages/:pageId` | 페이지 상세 조회 |
| POST | `/scroll/pages/:pageId/reaction` | 페이지 소감 및 감정 태그 저장 |
| GET | `/scroll/pages` | 전체 페이지 목록 (최신순·테마별·검색) |
| POST | `/scroll/trigger` | 두루마리 새 페이지 생성 트리거 (AI 제안 확정) |

### 메모리 (memory)

| 메서드 | 경로 | 설명 |
|--------|------|------|
| GET | `/memory` | 사용자 메모리 목록 조회 |
| DELETE | `/memory/:memoryId` | 특정 메모리 삭제 |
| DELETE | `/memory` | 전체 메모리 삭제 |

### 알림 (notifications)

| 메서드 | 경로 | 설명 |
|--------|------|------|
| GET | `/notifications` | 알림 목록 조회 |
| PATCH | `/notifications/:notificationId/read` | 알림 읽음 처리 |
| PATCH | `/notifications/read-all` | 전체 알림 읽음 처리 |
| GET | `/notifications/settings` | 알림 설정 조회 |
| PATCH | `/notifications/settings` | 알림 설정 변경 |

---

## 각 엔드포인트 상세

---

### 인증 (auth)

#### POST `/auth/register`

**설명:** 신규 사용자 회원가입. 가입 즉시 액세스·리프레시 토큰을 발급한다.

**Request Body:**
```json
{
  "email": "string",
  "password": "string (최소 8자)"
}
```

**Response:**
```json
{
  "userId": "string",
  "accessToken": "string",
  "refreshToken": "string",
  "onboardingCompleted": false
}
```

**에러 코드:**
- `400 INVALID_INPUT`: 이메일 형식 오류 또는 비밀번호 조건 미충족
- `409 EMAIL_ALREADY_EXISTS`: 이미 가입된 이메일

---

#### POST `/auth/login`

**설명:** 이메일·비밀번호로 로그인한다.

**Request Body:**
```json
{
  "email": "string",
  "password": "string"
}
```

**Response:**
```json
{
  "accessToken": "string",
  "refreshToken": "string",
  "onboardingCompleted": true,
  "onboardingStep": "partner_select | intimacy | basic_info | completed"
}
```

**에러 코드:**
- `401 INVALID_CREDENTIALS`: 이메일 또는 비밀번호 불일치

---

#### POST `/auth/refresh`

**설명:** 리프레시 토큰으로 새 액세스 토큰을 발급한다.

**Request Body:**
```json
{
  "refreshToken": "string"
}
```

**Response:**
```json
{
  "accessToken": "string"
}
```

**에러 코드:**
- `401 INVALID_REFRESH_TOKEN`: 유효하지 않거나 만료된 리프레시 토큰

---

### 사용자 (users)

#### GET `/users/me`

**설명:** 현재 로그인 사용자의 프로필과 기본 정보를 조회한다.

**Response:**
```json
{
  "id": "string",
  "name": "string | null",
  "birthDate": "YYYY-MM-DD | null",
  "birthCalendarType": "solar | lunar",
  "birthTime": "HH:mm | null",
  "birthTimeUnknown": false,
  "gender": "male | female | other | null",
  "onboardingCompleted": true,
  "speechTonePreference": "formal | casual",
  "selectedPartner": {
    "id": "string",
    "name": "string",
    "illustrationUrl": "string"
  }
}
```

---

#### PATCH `/users/me/basic-info`

**설명:** 온보딩 이후에도 설정 화면(P031)에서 기본 정보를 수정할 수 있다. 수정 시 만세력 재계산이 필요한 운세 데이터는 무효화된다.

**Request Body:** (변경할 항목만 포함)
```json
{
  "name": "string | null",
  "birthDate": "YYYY-MM-DD",
  "birthCalendarType": "solar | lunar",
  "birthTime": "HH:mm | null",
  "birthTimeUnknown": true,
  "gender": "male | female | other"
}
```

**Response:**
```json
{
  "updated": true,
  "fortuneInvalidated": true
}
```

**에러 코드:**
- `400 INVALID_DATE`: 날짜 형식 오류

---

### AI 파트너 (partners)

#### GET `/partners`

**설명:** 선택 가능한 AI 파트너 5인의 목록을 반환한다. 온보딩 파트너 선택 화면(P002)에서 사용한다.

**Response:**
```json
{
  "partners": [
    {
      "id": "string",
      "name": "아라",
      "nameEn": "Ara",
      "description": "봄볕처럼 스며드는 다정함. 말보다 먼저 마음을 알아채요.",
      "illustrationUrl": "string",
      "personalityTone": "string"
    }
  ]
}
```

---

#### POST `/partners/:partnerId/select`

**설명:** 온보딩에서 AI 파트너를 선택한다. `UserPartnerRelation`을 생성하고 `User.selectedPartnerId`를 업데이트한다.

**Request Body:**
```json
{
  "speechTonePreference": "formal | casual"
}
```

**Response:**
```json
{
  "partnerId": "string",
  "partnerName": "string",
  "speechTonePreference": "formal | casual",
  "relationCreatedAt": "ISO8601"
}
```

**에러 코드:**
- `404 PARTNER_NOT_FOUND`: 존재하지 않는 파트너 ID
- `409 PARTNER_ALREADY_SELECTED`: 이미 파트너를 선택한 사용자 (MVP: 교체 불가)

---

#### PATCH `/partners/me/speech-tone`

**설명:** 사용자가 반말을 먼저 사용한 시점, 또는 설정에서 말투를 변경할 때 호출한다.

**Request Body:**
```json
{
  "speechTone": "formal | casual",
  "userInitiated": true
}
```

**Response:**
```json
{
  "updated": true,
  "currentSpeechTone": "casual"
}
```

---

### 소울메이트·대화 (conversations)

#### POST `/conversations`

**설명:** 새 대화 세션을 시작한다. 운세 기반 대화 진입 시 `linkedFortuneId`를 함께 전달한다.

**Request Body:**
```json
{
  "conversationType": "daily_chat | worry_consult | emotion_care | bonding | fortune_based",
  "linkedFortuneId": "string | null"
}
```

**Response:**
```json
{
  "conversationId": "string",
  "conversationType": "string",
  "partnerId": "string",
  "startedAt": "ISO8601"
}
```

---

#### POST `/conversations/:conversationId/messages`

**설명:** 사용자 메시지를 전송하고 AI 파트너 응답을 받는다. 응답 생성에 0.6~1.2초의 의도된 지연이 포함된다. AI가 메모리를 인용할 경우 `isMemoryQuote`가 true이고 `quotedMemoryId`가 설정된다.

**Request Body:**
```json
{
  "content": "string"
}
```

**Response:**
```json
{
  "userMessage": {
    "id": "string",
    "role": "user",
    "content": "string",
    "sentAt": "ISO8601"
  },
  "aiMessage": {
    "id": "string",
    "role": "ai",
    "content": "string",
    "isMemoryQuote": false,
    "quotedMemoryId": "string | null",
    "sentAt": "ISO8601"
  },
  "conversationTypeUpdated": "emotion_care",
  "mirrorSuggestion": {
    "triggered": true,
    "area": "life_scene | compass | important_people | nowadays | null",
    "suggestedContent": "string | null",
    "tagId": "string | null"
  },
  "scrollSuggestion": {
    "triggered": true,
    "suggestedEventName": "string | null"
  },
  "safetyConcern": false
}
```

**에러 코드:**
- `404 CONVERSATION_NOT_FOUND`: 존재하지 않는 대화 ID
- `409 CONVERSATION_ENDED`: 이미 종료된 대화 세션

---

#### GET `/conversations/:conversationId/messages`

**설명:** 대화의 메시지 목록을 시간순으로 반환한다. 커서 기반 페이지네이션을 사용한다.

**Query Parameters:**
- `cursor`: 마지막으로 받은 메시지 ID (선택)
- `limit`: 페이지당 메시지 수 (기본값 30)

**Response:**
```json
{
  "messages": [
    {
      "id": "string",
      "role": "user | ai",
      "content": "string",
      "isMemoryQuote": false,
      "quotedMemoryId": "string | null",
      "sentAt": "ISO8601"
    }
  ],
  "nextCursor": "string | null",
  "hasMore": true
}
```

---

### 일지 (journals)

#### GET `/journals`

**설명:** 사용자의 일지 목록을 반환한다. 날짜순 정렬이 기본이며 도구 유형, 감정 태그로 필터링할 수 있다.

**Query Parameters:**
- `toolType`: `journal | letter | self_compassion | value_clarification` (선택)
- `emotion`: 감정 필터 (선택)
- `from`: 시작 날짜 `YYYY-MM-DD` (선택)
- `to`: 종료 날짜 `YYYY-MM-DD` (선택)
- `cursor`: 페이지네이션 커서 (선택)
- `limit`: 기본값 20

**Response:**
```json
{
  "journals": [
    {
      "id": "string",
      "toolType": "journal",
      "contentPreview": "string (앞 100자)",
      "emotionTag": {
        "emotion": "happy",
        "colorCode": "#FFD700",
        "emoji": "😊",
        "customWord": "string | null"
      },
      "createdAt": "ISO8601"
    }
  ],
  "nextCursor": "string | null"
}
```

---

#### POST `/journals`

**설명:** 새 일지를 작성한다. 음성·사진은 별도 업로드 후 URL을 전달한다.

**Request Body:**
```json
{
  "toolType": "journal | letter | self_compassion | value_clarification",
  "content": "string",
  "voiceUrl": "string | null",
  "photoUrl": "string | null",
  "dynamicPromptUsed": "string | null",
  "emotionTag": {
    "emotion": "happy | sad | angry | fearful | calm | lethargic | love",
    "customWord": "string | null"
  }
}
```

**Response:**
```json
{
  "id": "string",
  "toolType": "journal",
  "createdAt": "ISO8601",
  "treeUpdateScheduled": true
}
```

---

#### GET `/journals/prompt`

**설명:** 사용자 맥락(최근 대화·감정 흐름·시간대)에 맞는 동적 프롬프트 한 줄을 반환한다.

**Response:**
```json
{
  "prompt": "오늘 가장 마음에 남은 장면은?",
  "context": "recent_emotion | time_of_day | recent_conversation"
}
```

---

#### GET `/journals/tree`

**설명:** 키워드 기반 압축 정보 트리를 반환한다. 노드 크기는 빈도와 최근성 가중치 반영.

**Response:**
```json
{
  "nodes": [
    {
      "id": "string",
      "keyword": "취업",
      "frequency": 15,
      "recencyWeight": 0.85,
      "lastSeenAt": "ISO8601"
    }
  ],
  "edges": [
    {
      "fromNodeId": "string",
      "toNodeId": "string",
      "coOccurrenceCount": 7
    }
  ]
}
```

---

#### GET `/journals/tree/nodes/:nodeId`

**설명:** 특정 키워드 노드와 연관된 일지 목록을 최근 가중치 순으로 반환한다.

**Response:**
```json
{
  "nodeKeyword": "취업",
  "journals": [
    {
      "id": "string",
      "contentPreview": "string",
      "createdAt": "ISO8601"
    }
  ]
}
```

---

### 거울 (mirror)

#### GET `/mirror`

**설명:** 거울 전체를 5영역 태그와 함께 반환한다. `clarityScore`로 전체 또렷함 수준을 표현한다.

**Response:**
```json
{
  "id": "string",
  "nickname": "string | null",
  "selfIntroduction": "string | null",
  "clarityScore": 0.45,
  "areas": {
    "important_people": [
      {
        "id": "string",
        "content": "엄마",
        "sourceType": "user_direct | ai_suggestion | value_clarification",
        "isActive": true,
        "createdAt": "ISO8601"
      }
    ],
    "life_scene": [],
    "compass": [],
    "nowadays": []
  }
}
```

---

#### POST `/mirror/tags`

**설명:** 사용자가 직접 거울 태그를 추가한다.

**Request Body:**
```json
{
  "area": "important_people | life_scene | compass | nowadays",
  "content": "string"
}
```

**Response:**
```json
{
  "id": "string",
  "area": "important_people",
  "content": "string",
  "sourceType": "user_direct",
  "isActive": true,
  "createdAt": "ISO8601"
}
```

---

#### POST `/mirror/tags/:tagId/confirm`

**설명:** AI가 제안한 거울 태그를 사용자가 수락 처리한다. 소울메이트 대화에서 거울 추가 제안에 수락할 때 호출한다.

**Response:**
```json
{
  "id": "string",
  "userConfirmed": true,
  "clarityScoreUpdated": 0.50
}
```

---

### 운세 (fortune)

#### GET `/fortune/today`

**설명:** 오늘의 운세를 반환한다. 당일 운세가 없으면 만세력 엔진이 자동으로 계산하여 생성한다.

**Response:**
```json
{
  "id": "string",
  "fortuneType": "daily",
  "period": "2026-05-09",
  "headlineText": "오늘은 흐름을 거스르지 않는 날",
  "fullContent": "string | null (열람 전에는 null)",
  "tarotCard": {
    "id": "string",
    "cardName": "별",
    "cardNameEn": "The Star",
    "illustrationUrl": "string"
  },
  "actionFrame": {
    "careful": "string | null",
    "focus": "string | null",
    "prevent": "string | null"
  },
  "viewed": false,
  "generatedAt": "ISO8601"
}
```

---

#### POST `/fortune/today/view`

**설명:** 운세 카드를 탭하여 전문을 열람하는 시점에 호출한다. `viewed = true`로 변경하고 `fullContent`를 반환한다. 하루 1회 제한은 이 시점 이후에 적용된다.

**Response:**
```json
{
  "id": "string",
  "fullContent": "string",
  "actionFrame": {
    "careful": "string",
    "focus": "string",
    "prevent": "string"
  },
  "aiGreeting": "오늘 이 흐름, 요즘 네 상황이랑 닿는 부분이 있어?",
  "viewedAt": "ISO8601"
}
```

---

#### GET `/fortune/monthly`

**설명:** 이번 달 운세를 반환한다. 없으면 생성한다. 월 단위 "큰 흐름—주의할 구간—기회의 구간" 구조로 제공한다.

**Response:**
```json
{
  "id": "string",
  "fortuneType": "monthly",
  "period": "2026-05",
  "headlineText": "string",
  "fullContent": "string",
  "generatedAt": "ISO8601"
}
```

---

### 운명의 두루마리 (scroll)

#### GET `/scroll`

**설명:** 운명의 서 루트 정보와 서두 챕터 생성 여부를 반환한다.

**Response:**
```json
{
  "id": "string",
  "partnerId": "string",
  "hasPrologueChapter": true,
  "totalChapters": 3,
  "totalPages": 12,
  "lastUpdatedAt": "ISO8601",
  "hasUnreadNotification": true
}
```

---

#### GET `/scroll/chapters`

**설명:** 챕터 계층 목록을 반환한다. `parentChapterId`가 null인 항목이 메인 챕터, 있는 항목이 서브 챕터다.

**Query Parameters:**
- `type`: `prologue | main | sub` (선택)

**Response:**
```json
{
  "chapters": [
    {
      "id": "string",
      "chapterType": "prologue",
      "title": "타고난 운명",
      "theme": "null | string",
      "chapterOrder": 0,
      "parentChapterId": null,
      "subChapters": [
        {
          "id": "string",
          "chapterType": "sub",
          "title": "연애",
          "theme": "love",
          "chapterOrder": 1,
          "pageCount": 3
        }
      ],
      "pageCount": 1,
      "createdAt": "ISO8601"
    }
  ]
}
```

---

#### GET `/scroll/pages/:pageId`

**설명:** 운명의 서 단일 페이지를 반환한다. 본문은 AI 파트너가 작성한 산문이며, 수정 불가 원칙에 따라 수정 엔드포인트는 제공하지 않는다.

**Response:**
```json
{
  "id": "string",
  "chapterId": "string",
  "content": "string (AI 파트너 산문)",
  "branchingSection": "string (이 시점의 갈래)",
  "userReaction": "accept | want_change | silent | null",
  "userFeedback": "string | null",
  "emotionTag": {
    "emotion": "string | null",
    "emoji": "string | null"
  },
  "createdAt": "ISO8601",
  "readAt": "ISO8601 | null"
}
```

---

#### POST `/scroll/pages/:pageId/reaction`

**설명:** 페이지를 읽은 후 소감·제안 사이클(P028)에서 사용자의 소감과 감정 태그를 저장한다. 저장된 내용은 다음 페이지 생성의 재료로 사용된다.

**Request Body:**
```json
{
  "userReaction": "accept | want_change | silent",
  "userFeedback": "string | null",
  "emotion": "happy | sad | angry | fearful | calm | lethargic | love | null"
}
```

**Response:**
```json
{
  "saved": true,
  "aiSuggestion": {
    "type": "maintain | change | none",
    "content": "string | null"
  }
}
```

---

#### GET `/scroll/pages`

**설명:** 전체 페이지 목록을 조회한다. 최신순·테마별·키워드 검색을 지원한다.

**Query Parameters:**
- `sort`: `latest | theme` (기본값 `latest`)
- `theme`: 테마 필터 (선택)
- `keyword`: 키워드 검색 (선택)
- `cursor`: 페이지네이션 커서 (선택)
- `limit`: 기본값 20

**Response:**
```json
{
  "pages": [
    {
      "id": "string",
      "chapterId": "string",
      "chapterTitle": "string",
      "contentPreview": "string (앞 150자)",
      "createdAt": "ISO8601",
      "hasUnread": true
    }
  ],
  "nextCursor": "string | null"
}
```

---

#### POST `/scroll/trigger`

**설명:** 소울메이트 대화에서 AI가 새 페이지 제안을 했고 사용자가 확정(수락 또는 다른 사건명 제안)했을 때 호출한다. 두루마리 위치를 결정하고 페이지를 생성한 뒤 변화 알림을 트리거한다.

**Request Body:**
```json
{
  "conversationId": "string",
  "eventName": "string (사용자가 수락하거나 제안한 사건명)",
  "confirmedByUser": true
}
```

**Response:**
```json
{
  "page": {
    "id": "string",
    "chapterId": "string",
    "chapterType": "main | sub",
    "isNewChapter": true,
    "createdAt": "ISO8601"
  },
  "notification": {
    "id": "string",
    "isPersistent": true
  }
}
```

**에러 코드:**
- `400 PROLOGUE_REQUIRED`: 서두 챕터가 아직 생성되지 않음
- `400 USER_CONFIRMATION_REQUIRED`: `confirmedByUser`가 false

---

### 메모리 (memory)

#### GET `/memory`

**설명:** AI가 참조하는 사용자 메모리 목록을 반환한다. 설정 화면(P033)에서 비가시적으로 배치되는 기능으로, 개인정보 권리 보장을 위해 제공한다.

**Query Parameters:**
- `memoryType`: `basic_info | daily_context | growth_narrative` (선택)
- `category`: `nickname | important_people | life_scene | compass | nowadays` (선택)
- `cursor`: 페이지네이션 커서 (선택)
- `limit`: 기본값 30

**Response:**
```json
{
  "memories": [
    {
      "id": "string",
      "memoryType": "daily_context",
      "category": "life_scene",
      "content": "string",
      "sourceType": "conversation | journal | user_direct",
      "recordedAt": "ISO8601"
    }
  ],
  "nextCursor": "string | null"
}
```

---

#### DELETE `/memory/:memoryId`

**설명:** 특정 메모리 항목을 삭제한다. 삭제된 메모리는 이후 AI 응답 생성에 참조되지 않는다.

**Response:**
```json
{
  "deleted": true,
  "memoryId": "string"
}
```

**에러 코드:**
- `404 MEMORY_NOT_FOUND`: 존재하지 않는 메모리 ID
- `403 FORBIDDEN`: 본인 메모리가 아닌 경우

---

#### DELETE `/memory`

**설명:** 전체 메모리를 삭제한다. 삭제는 불가역적이며, 거울·두루마리의 기존 내용은 유지된다.

**Response:**
```json
{
  "deleted": true,
  "deletedCount": 142
}
```

---

### 알림 (notifications)

#### GET `/notifications`

**설명:** 사용자의 알림 목록을 반환한다. `isPersistent`가 true인 항목(운명의 서 헤더 인디케이터)은 읽기 전까지 유지된다.

**Response:**
```json
{
  "notifications": [
    {
      "id": "string",
      "notificationType": "scroll_new_page | scroll_new_chapter | monthly_fortune | yearly_fortune | journal_reminder",
      "referenceId": "string | null",
      "isRead": false,
      "isPersistent": true,
      "triggeredAt": "ISO8601"
    }
  ],
  "unreadCount": 2,
  "hasPersistentUnread": true
}
```

---

#### PATCH `/notifications/settings`

**설명:** 알림 유형별 활성화 여부와 저널 알람 시간대를 설정한다.

**Request Body:**
```json
{
  "scrollNotification": true,
  "monthlyFortuneNotification": true,
  "yearlyFortuneNotification": true,
  "journalReminderEnabled": true,
  "journalReminderTimes": ["21:00", "22:30"]
}
```

**Response:**
```json
{
  "updated": true,
  "settings": {
    "scrollNotification": true,
    "monthlyFortuneNotification": true,
    "yearlyFortuneNotification": true,
    "journalReminderEnabled": true,
    "journalReminderTimes": ["21:00", "22:30"]
  }
}
```

---

# 개정 (Revisions)

## 공통 응답 형식.v2 — 2026-05-10
> 기반: 본문 §기본 정보 (v1) — `{ "success": true, "data": ..., "error": null }`
> 사유: 구현 단계에서 `.claude/rules/conventions.md` §5-1이 `{ ok: true, data: ... }` 형태를 채택하여 백엔드 `apiSuccess`/`apiError`, 프론트 `apiFetch`, 통합·E2E 테스트 어설션, `packages/shared/types/errors.ts`의 `ApiSuccessResponse`/`ApiErrorResponse` 모두 `ok` 필드로 통일됨. 본 항목은 사후 정합화이며 의미적 차이는 없다.
> 영향: 본 문서 본문의 envelope 예시를 참고할 때 v2를 권위로 본다. 코드/테스트 변경 없음.
> 컨펌: 2026-05-10 사용자

**성공 응답:**
```json
{
  "ok": true,
  "data": { ... }
}
```

**오류 응답:**
```json
{
  "ok": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "사용자에게 보여줄 메시지"
  }
}
```

`code`는 `packages/shared/types/errors.ts`의 `ErrorCode` 유니온 값. UI는 `code`로 분기하고 `message`는 표시용. 본문 v1의 `success`/`error: null` 필드는 사용하지 않는다.

---

## 사용자/파트너 라우트 시그니처.v2 — 2026-05-10
> 기반: 본문 §사용자 / §AI 파트너 (v1)
> 사유: 구현 단계에서 라우트 메서드/경로가 다음과 같이 결정됨. 동작 변경 없음, 라우팅 경로/메서드 표기만 코드와 동기화.
> 영향: 프론트 api 클라이언트는 v2 시그니처를 사용한다. 본문 v1의 시그니처는 더 이상 호출하지 않는다.
> 컨펌: 2026-05-10 사용자

| 본문 v1 | 코드 v2 (현 권위) | 비고 |
|---|---|---|
| `PATCH /users/me/basic-info` | `POST /users/me/basic-info` | 최초 생성 시점 1회성 호출이라 PATCH 대신 POST. 추가로 `PATCH /users/me`가 일반 프로필 patch 용도로 별도 존재. |
| `POST /partners/:partnerId/select` | `PUT /partners/select` | 단일 사용자에게 단일 파트너만 선택 가능하므로 idempotent PUT + body의 `partnerId`로 표현. |
| `PATCH /partners/me/speech-tone` | `PATCH /partners/speech-tone` | `/me` 세그먼트는 인증 토큰의 sub로 식별되므로 경로에서 생략. |

---

## 라우팅 안전망 추가.v1 — 2026-05-10
> 기반: 본문 전체 (v1) — 미정의 라우트 동작 미명시
> 사유: SSR catch-all `/*`이 미구현 `/api/v1/*` 경로를 HTML 200으로 폴스루해 클라이언트 디버깅을 막던 결함을 수정.
> 영향: 클라이언트는 미정의 `/api/v1/*` 호출에 대해 `{ ok: false, error: { code: "NOT_FOUND" } }` 와 404 상태를 받는다.
> 컨펌: 2026-05-10 사용자

`/api/v1/*` 경로 중 본 문서에 정의되지 않은 라우트는 다음을 반환한다.

```json
HTTP 404
{
  "ok": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "No route: <METHOD> <path>"
  }
}
```

---

## 인증 보호 라우트의 토큰 누락 응답.v1 — 2026-05-10
> 기반: 본문 §인증 (v1) — 토큰 누락/만료 시 응답 코드 명시 부재
> 사유: 모든 보호 라우트는 진입 시 `verifyAuth` 미들웨어를 통과하며, 결과는 `apiError(code, message, 401)`로 일관 처리.
> 영향: 클라이언트는 401을 받으면 `code` 값을 보고 `AUTH_MISSING` (헤더 없음) / `AUTH_INVALID` (서명·페이로드 손상) / `AUTH_EXPIRED` (만료)를 구분해 분기한다.
> 컨펌: 2026-05-10 사용자

| 상황 | code | status |
|---|---|---|
| Authorization 헤더 없음 / Bearer 접두사 아님 | `AUTH_MISSING` | 401 |
| 토큰 형식 손상 / 서명 불일치 / payload 파싱 실패 | `AUTH_INVALID` | 401 |
| 토큰 만료 | `AUTH_EXPIRED` | 401 |

---

## 코드에 있으나 본문 v1에 없는 엔드포인트.v1 — 2026-05-10
> 기반: 본문 §인증·§사용자·§운세·§알림 (v1)
> 사유: 구현 단계에서 클라이언트 UX·세션 관리상 필요해 추가됨. 본 항목은 추가 사실의 사후 기록.
> 영향: 본문 v1의 도메인별 엔드포인트 목록이 권위가 아니다. 본 v1 항목과 합쳐 읽는다.
> 컨펌: 2026-05-10 사용자

| 메서드 | 경로 | 용도 |
|---|---|---|
| POST | `/auth/logout` | 현재 refresh token row 삭제 후 로그아웃. body 없음. |
| PATCH | `/users/me` | 일반 프로필 patch (basic-info 외 항목). |
| GET | `/fortune/yearly` | `/fortune/monthly`과 동일 패턴, 연 단위. |
| GET | `/notifications/unread-count` | 미읽음 알림 수만 반환 (`{ count: number }`). 뱃지 표시용. |
| PATCH | `/notifications/:id/read` | 알림 1건만 읽음 처리. 본문 v1의 일괄 처리와 별개. |
