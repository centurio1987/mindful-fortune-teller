export type JournalToolType = "journal" | "letter" | "self_compassion" | "value_clarification";

/** 사용자 일지 엔트리 */
export interface Journal {
  id: string;
  userId: string;
  toolType: JournalToolType;
  content: string;
  voiceUrl?: string | null;
  photoUrl?: string | null;
  emotionTags: JournalEmotionTag[];
  dynamicPromptUsed: string | null;
  aiReferenceEnabled: boolean;
  createdAt: string; // ISO8601
  updatedAt: string; // ISO8601
}

/** 저널 감정 태그 (6~8개 팔레트 한정) */
export interface JournalEmotionTag {
  id: string;
  journalId: string;
  emotion: "happy" | "sad" | "angry" | "fearful" | "calm" | "lethargic" | "love";
  colorCode: string;
  emoji: string;
  customWord: string | null;
  taggedAt: string; // ISO8601
}

/** 압축 정보 트리 노드 */
export interface JournalTreeNode {
  id: string;
  userId: string;
  keyword: string;
  frequency: number;
  recencyWeight: number;
  lastSeenAt: string; // ISO8601
  updatedAt: string; // ISO8601
}

/** 트리 간선 (노드 간 공기출현 관계) */
export interface JournalTreeEdge {
  id: string;
  fromNodeId: string;
  toNodeId: string;
  coOccurrenceCount: number;
}
