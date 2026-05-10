/** AI 학습 개인 맥락 메모리 */
export interface UserMemory {
  id: string;
  userId: string;
  memoryType: "basic_info" | "daily_context" | "growth_narrative";
  category: "nickname" | "important_people" | "life_scene" | "compass" | "nowadays";
  content: string;
  sourceType: "conversation" | "journal" | "user_direct";
  sourceId: string | null;
  userConfirmed: boolean;
  recordedAt: string; // ISO8601
  expiresAt: string | null; // 요즘 영역 자동 흐려짐용
}
