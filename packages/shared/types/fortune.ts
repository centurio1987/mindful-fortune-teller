/** 만세력 계산 원시 데이터 (JSON으로 DB 저장) */
export interface SajuData {
  yearPillar: string;
  monthPillar: string;
  dayPillar: string;
  hourPillar: string | null;
  dayMaster: string;
  elements: Record<string, number>;
  raw: unknown;
}

/** 타로 메이저 아르카나 카드 (22장 정적) */
export interface FortuneCard {
  id: string;
  cardName: string; // 한글명
  cardNameEn: string;
  arcanaType: "major";
  arcanaNumber: number; // 0~21
  illustrationUrl: string;
  keywords: string;
  uprightMeaning: string;
  reversedMeaning: string;
}

/** "조심·집중·예방" 행동 프레임 */
export interface ActionFrame {
  careful: string | null;
  focus: string | null;
  prevent: string | null;
}

/** 일/월/연 운세 엔티티 */
export interface DailyFortune {
  id: string;
  userId: string;
  partnerId: string;
  fortuneType: "daily" | "monthly" | "yearly";
  period: string; // YYYY-MM-DD / YYYY-MM / YYYY
  sajuData: string; // JSON
  tarotCardId: string | null;
  headlineText: string;
  fullContent: string | null;
  actionFrameCareful: string | null;
  actionFrameFocus: string | null;
  actionFramePrevent: string | null;
  viewed: boolean;
  generatedAt: string; // ISO8601
  viewedAt: string | null; // ISO8601
}
