/** 거울 영역 유형 */
export type MirrorArea = "important_people" | "life_scene" | "compass" | "nowadays";

/** 사용자 자아상 스냅샷 */
export interface Mirror {
  id: string;
  userId: string;
  nickname: string | null; // 호칭 (단일 값)
  selfIntroduction: string | null;
  clarityScore: number; // 0.0~1.0
  createdAt: string; // ISO8601
  updatedAt: string; // ISO8601
}

/** 거울 4영역(호칭 제외)의 개별 항목 */
export interface MirrorTag {
  id: string;
  mirrorId: string;
  area: MirrorArea;
  content: string;
  sourceType: "user_direct" | "ai_suggestion" | "value_clarification";
  isActive: boolean;
  userConfirmed: boolean;
  clarityDecayAt: string | null; // 요즘 영역: 자동 흐려짐 기준시각
  createdAt: string; // ISO8601
  updatedAt: string; // ISO8601
}
