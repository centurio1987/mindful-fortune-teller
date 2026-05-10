/**
 * 한국 만세력 사주 계산 엔진 — 공개 타입 정의
 */

export type Stem = "甲" | "乙" | "丙" | "丁" | "戊" | "己" | "庚" | "辛" | "壬" | "癸";
export type Branch =
  | "子"
  | "丑"
  | "寅"
  | "卯"
  | "辰"
  | "巳"
  | "午"
  | "未"
  | "申"
  | "酉"
  | "戌"
  | "亥";

export interface Pillar {
  stem: Stem;
  branch: Branch;
}

export interface SajuInput {
  /** 생년월일 (YYYY-MM-DD). isLunar=true이면 음력 날짜 */
  date: string;
  /** 생시 (HH:mm, KST 기준) */
  time: string;
  /** 음력 여부 (false=양력, true=음력) */
  isLunar?: boolean;
  /** 음력 윤달 여부 */
  isLeapMonth?: boolean;
  /** 출생지 (미지정 시 서울 기본값 적용) */
  location?: {
    name?: string;
    lat: number;
    lon: number;
  };
}

export interface SajuResult {
  yearPillar: Pillar;
  monthPillar: Pillar;
  dayPillar: Pillar;
  hourPillar: Pillar;
  meta: {
    /** LMT 보정 적용 분 (양수=UTC+, 음수=UTC-) */
    appliedLmtMinutes: number;
    /** 야자시(夜子時) 적용 여부 */
    appliedYajasi: boolean;
    /** 내부 계산에 사용된 양력 날짜 (YYYY-MM-DD) */
    solarDate: string;
    /** 음력 날짜 (isLunar=true일 때) */
    lunarDate?: string;
  };
}
