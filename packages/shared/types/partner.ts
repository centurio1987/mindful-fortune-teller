/** AI 파트너 퍼소나 (5인 정적 데이터) */
export interface AIPartner {
  id: string;
  name: string; // 아라/루아/세나/오로/나이
  nameEn: string;
  description: string;
  illustrationUrl: string;
  personalityTone: string;
}

/** 사용자 ↔ AI 파트너 관계 진화 상태 */
export interface UserPartnerRelation {
  id: string;
  userId: string;
  partnerId: string;
  intimacyScore: number;
  conversationCount: number;
  currentSpeechTone: "formal" | "casual";
  speechToneSwitched: boolean;
  firstContactAt: string; // ISO8601
  lastInteractionAt: string; // ISO8601
}
