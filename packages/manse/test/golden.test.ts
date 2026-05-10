/**
 * 골든 테스트 — cases.json의 모든 케이스를 사주 엔진으로 검증
 *
 * 합격 기준: 지원 입력 범위(1900~2100)의 모든 케이스 4기둥 100% 일치
 * 실행: bun test packages/manse/
 */

import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { getSajuPillars } from "../src/index.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const cases = JSON.parse(readFileSync(join(__dirname, "golden", "cases.json"), "utf-8")) as Array<{
  id: string;
  category: string;
  input: {
    date: string;
    time: string;
    isLunar: boolean;
    isLeapMonth: boolean;
    location?: { name?: string; lat: number; lon: number };
  };
  expected: {
    yearPillar: { stem: string; branch: string };
    monthPillar: { stem: string; branch: string };
    dayPillar: { stem: string; branch: string };
    hourPillar: { stem: string; branch: string };
  };
  notes: string;
}>;

const p = (pillar: { stem: string; branch: string }) => pillar.stem + pillar.branch;

describe("사주 엔진 골든 테스트", () => {
  for (const c of cases) {
    test(`[${c.id}] ${c.category} — ${c.input.date} ${c.input.time}${c.input.isLunar ? " (음력)" : ""}`, () => {
      const result = getSajuPillars({
        date: c.input.date,
        time: c.input.time,
        isLunar: c.input.isLunar,
        isLeapMonth: c.input.isLeapMonth,
        location: c.input.location,
      });

      expect(result.yearPillar.stem + result.yearPillar.branch, `[${c.id}] 년주`).toBe(
        p(c.expected.yearPillar)
      );
      expect(result.monthPillar.stem + result.monthPillar.branch, `[${c.id}] 월주`).toBe(
        p(c.expected.monthPillar)
      );
      expect(result.dayPillar.stem + result.dayPillar.branch, `[${c.id}] 일주`).toBe(
        p(c.expected.dayPillar)
      );
      expect(result.hourPillar.stem + result.hourPillar.branch, `[${c.id}] 시주`).toBe(
        p(c.expected.hourPillar)
      );

      // 야자시 메타 검증
      const [h] = c.input.time.split(":").map(Number);
      if (c.category === "자시경계" && h === 23) {
        expect(result.meta.appliedYajasi, `[${c.id}] 야자시 meta`).toBe(true);
      }
    });
  }
});
