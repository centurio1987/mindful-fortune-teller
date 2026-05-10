// @ts-nocheck — pre-existing package; strict checks handled by packages/manse/tsconfig.json
/**
 * 한국 만세력(萬歲曆) 사주(四柱) 계산 엔진
 *
 * 공개 API: getSajuPillars(input: SajuInput): SajuResult
 *
 * 특징:
 *   - 야자시(夜子時) 하드코딩: 23:00~23:59 KST → 익일 일주 사용
 *   - KST→UTC 변환 후 년/월주 절기 판정 (분 단위 정밀도)
 *   - KST 날짜 기반 일주 (KST 자정 = 일주 경계)
 *   - KST 시각 기반 시주 — 五虎遁年法
 *   - 음력 입력 지원 (korean-lunar-calendar 전처리)
 *   - 지원 범위: 1900-01-01 ~ 2100-12-31
 *
 * Known Limitations (자세한 내용은 README.md 참조):
 *   - 서머타임(1948~1960, 1987~1988): 자동 보정 없음 — 실제 KST로 변환 후 입력 필요
 *   - 역사적 KST 변경(1908, 1912, 1954, 1961): 자동 보정 없음
 *   - LMT 보정: 기본 미적용 (meta.appliedLmtMinutes=0)
 *   - 절기 경계 ±30분 이내: 테이블 vs 천문 계산 오차 가능
 */

import KoreanLunarCalendar from "korean-lunar-calendar";
import { Solar } from "lunar-javascript";
import type { Branch, Pillar, SajuInput, SajuResult, Stem } from "./types.js";
import { isYajasi, yajasiDayOffset } from "./yajasi.js";

export type { SajuInput, SajuResult, Pillar, Stem, Branch };
export { isYajasi };

// ─────────────────────────────────
// 상수
// ─────────────────────────────────
const STEMS: readonly Stem[] = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"];
const BRANCHES: readonly Branch[] = [
  "子",
  "丑",
  "寅",
  "卯",
  "辰",
  "巳",
  "午",
  "未",
  "申",
  "酉",
  "戌",
  "亥",
];

const MIN_YEAR = 1900;
const MAX_YEAR = 2100;

// ─────────────────────────────────
// 입력 검증
// ─────────────────────────────────
function validateInput(input: SajuInput): void {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) {
    throw new TypeError(`날짜 형식 오류 (YYYY-MM-DD 필요): ${input.date}`);
  }
  if (!/^\d{2}:\d{2}$/.test(input.time)) {
    throw new TypeError(`시각 형식 오류 (HH:mm 필요): ${input.time}`);
  }
  const [y] = input.date.split("-").map(Number);
  if (Number.isNaN(y) || y < MIN_YEAR || y > MAX_YEAR) {
    throw new RangeError(
      `지원 날짜 범위를 벗어났습니다: ${input.date}. ` +
        `지원 범위: ${MIN_YEAR}-01-01 ~ ${MAX_YEAR}-12-31`
    );
  }
}

// ─────────────────────────────────
// 음력 → 양력 변환
// ─────────────────────────────────
function lunarToSolarDate(lunarDate: string, isLeapMonth: boolean): string {
  const [ly, lm, ld] = lunarDate.split("-").map(Number);
  const cal = new KoreanLunarCalendar();
  cal.setLunarDate(ly, lm, ld, isLeapMonth);
  const sol = cal.getSolarCalendar();
  return `${sol.year}-${String(sol.month).padStart(2, "0")}-${String(sol.day).padStart(2, "0")}`;
}

// ─────────────────────────────────
// KST → UTC 변환
// ─────────────────────────────────
function kstToUTC(solarDate: string, kstTime: string): Date {
  const [y, m, d] = solarDate.split("-").map(Number);
  const [h, mn] = kstTime.split(":").map(Number);
  return new Date(Date.UTC(y, m - 1, d, h, mn) - 9 * 3600 * 1000);
}

// ─────────────────────────────────
// 날짜에 N일 더하기
// ─────────────────────────────────
function addDaysToDate(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`;
}

// ─────────────────────────────────
// 시지(時支) 인덱스 (KST 시각 기준)
// 子: 23,0 / 丑:1,2 / 寅:3,4 / ... / 亥:21,22
// ─────────────────────────────────
function hourBranchIdx(kstHour: number): number {
  if (kstHour === 23 || kstHour === 0) return 0; // 子
  return Math.ceil(kstHour / 2); // 1→丑, 2→丑, ..., 22→亥
}

// ─────────────────────────────────
// 시주 계산 — 五虎遁年法
// 甲己→甲子, 乙庚→丙子, 丙辛→戊子, 丁壬→庚子, 戊癸→壬子
// ─────────────────────────────────
function calcHourPillar(dayGanZhi: string, kstHour: number): Pillar {
  const dayStemIdx = STEMS.indexOf(dayGanZhi.charAt(0) as Stem);
  if (dayStemIdx === -1) throw new Error(`일주 천간 파싱 실패: "${dayGanZhi}"`);
  const startIdx = [0, 2, 4, 6, 8][dayStemIdx % 5];
  if (startIdx === undefined) throw new Error("startIdx lookup failed");
  const bIdx = hourBranchIdx(kstHour);
  const stem = STEMS[(startIdx + bIdx) % 10];
  if (!stem) throw new Error("STEMS lookup failed");
  const branch = BRANCHES[bIdx];
  if (!branch) throw new Error("BRANCHES lookup failed");
  return { stem, branch };
}

// ─────────────────────────────────
// 간지 문자열 → Pillar
// ─────────────────────────────────
function ganZhiToPillar(gz: string): Pillar {
  const stem = gz.charAt(0) as Stem;
  const branch = gz.charAt(1) as Branch;
  if (!STEMS.includes(stem) || !BRANCHES.includes(branch)) {
    throw new Error(`간지 파싱 실패: "${gz}"`);
  }
  return { stem, branch };
}

// ─────────────────────────────────
// 년/월주: UTC 기준 EightChar에서 추출
// ─────────────────────────────────
function getYearMonthPillars(utcDate: Date): { year: Pillar; month: Pillar } {
  const sol = Solar.fromYmdHms(
    utcDate.getUTCFullYear(),
    utcDate.getUTCMonth() + 1,
    utcDate.getUTCDate(),
    utcDate.getUTCHours(),
    utcDate.getUTCMinutes(),
    0
  );
  const ec = sol.getLunar().getEightChar();
  return {
    year: ganZhiToPillar(ec.getYear()),
    month: ganZhiToPillar(ec.getMonth()),
  };
}

// ─────────────────────────────────
// 일주: KST 달력 날짜 기준 (시각 무관)
// ─────────────────────────────────
function getDayPillar(kstSolarDate: string): Pillar {
  const [y, m, d] = kstSolarDate.split("-").map(Number);
  const sol = Solar.fromYmd(y, m, d);
  return ganZhiToPillar(sol.getLunar().getEightChar().getDay());
}

// ─────────────────────────────────
// ★ 공개 API
// ─────────────────────────────────

/**
 * 사주(四柱) 4기둥을 계산하여 반환합니다.
 *
 * @param input 생년월일시 입력 (KST 기준)
 * @returns 년주·월주·일주·시주 및 메타 정보
 * @throws {RangeError} 지원 범위(1900~2100) 벗어날 때
 * @throws {TypeError}  날짜/시각 형식 오류 시
 *
 * @example
 * ```ts
 * import { getSajuPillars } from '@wrtn/manse';
 *
 * const result = getSajuPillars({
 *   date: '1990-03-15',
 *   time: '14:30',
 * });
 * // result.yearPillar  = { stem: '庚', branch: '午' }
 * // result.monthPillar = { stem: '己', branch: '卯' }
 * // result.dayPillar   = { stem: '己', branch: '卯' }
 * // result.hourPillar  = { stem: '辛', branch: '未' }
 * ```
 */
export function getSajuPillars(input: SajuInput): SajuResult {
  validateInput(input);

  const [kstH] = input.time.split(":").map(Number);

  // 1. 양력 날짜 결정 (음력이면 변환)
  let solarDate: string;
  let lunarDateMeta: string | undefined;
  if (input.isLunar) {
    lunarDateMeta = input.date;
    solarDate = lunarToSolarDate(input.date, input.isLeapMonth ?? false);
  } else {
    solarDate = input.date;
  }

  // 2. 야자시 판별
  const yajasi = isYajasi(kstH);
  const dayOffset = yajasiDayOffset(kstH);

  // 3. 년/월주: KST→UTC 변환 후 절기 판정
  const utcDate = kstToUTC(solarDate, input.time);
  const { year: yearPillar, month: monthPillar } = getYearMonthPillars(utcDate);

  // 4. 일주: KST 날짜 기준 (야자시이면 익일)
  const daySolarDate = dayOffset !== 0 ? addDaysToDate(solarDate, dayOffset) : solarDate;
  const dayPillar = getDayPillar(daySolarDate);

  // 5. 시주: KST 시각 + 일주 천간 기반
  const hourPillar = calcHourPillar(dayPillar.stem + dayPillar.branch, kstH);

  return {
    yearPillar,
    monthPillar,
    dayPillar,
    hourPillar,
    meta: {
      appliedLmtMinutes: 0,
      appliedYajasi: yajasi,
      solarDate,
      ...(lunarDateMeta ? { lunarDate: lunarDateMeta } : {}),
    },
  };
}
