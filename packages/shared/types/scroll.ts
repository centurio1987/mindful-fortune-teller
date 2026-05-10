/** 운명의 서 루트 엔티티 */
export interface ScrollOfDestiny {
  id: string;
  userId: string;
  partnerId: string;
  hasPrologueChapter: boolean;
  createdAt: string; // ISO8601
  updatedAt: string; // ISO8601
}

/** 챕터 계층 (서두/메인/서브) */
export interface ScrollChapter {
  id: string;
  scrollId: string;
  parentChapterId: string | null; // 서브 챕터인 경우 부모 메인 챕터 ID
  chapterType: "prologue" | "main" | "sub";
  title: string;
  theme: string | null; // love/career/family/self/etc
  chapterOrder: number;
  createdAt: string; // ISO8601
}

/** AI 파트너가 작성한 운명의 서 개별 페이지 */
export interface ScrollPage {
  id: string;
  chapterId: string;
  content: string; // AI 파트너 산문 본문 (수정 불가)
  branchingSection: string | null; // 이 시점의 갈래 텍스트
  userReaction: "accept" | "want_change" | "silent" | null;
  userFeedback: string | null;
  userEmotion: string | null; // 소감용 감정 태그 (저널 팔레트 동일)
  sourceConversationId: string | null;
  notificationSent: boolean;
  createdAt: string; // ISO8601
  readAt: string | null; // ISO8601
}
