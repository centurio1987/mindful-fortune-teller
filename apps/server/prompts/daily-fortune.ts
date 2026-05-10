// apps/server/prompts/daily-fortune.ts — Claude prompt for daily/monthly/yearly fortune generation
// ADR: User PII (name, raw birth date) is never injected into prompts.
//      Only anonymized saju pillars and fortune period are used.
import { z } from "zod";

export interface DailyFortuneInput {
  // Anonymized saju pillars (no PII)
  sajuPillars: {
    yearPillar: { stem: string; branch: string };
    monthPillar: { stem: string; branch: string };
    dayPillar: { stem: string; branch: string };
    hourPillar: { stem: string; branch: string };
  };
  fortuneType: "daily" | "monthly" | "yearly";
  period: string; // YYYY-MM-DD / YYYY-MM / YYYY
  partnerPersonalityTone: string; // AI partner's personality descriptor
}

export interface DailyFortuneOutput {
  headlineText: string;
  fullContent: string;
  actionFrame: {
    careful: string; // 조심
    focus: string; // 집중
    prevent: string; // 예방
  };
}

// Zod schema for Claude response validation
const DailyFortuneResponseSchema = z.object({
  headlineText: z.string().min(1).max(100),
  fullContent: z.string().min(10),
  actionFrame: z.object({
    careful: z.string().min(1).max(200),
    focus: z.string().min(1).max(200),
    prevent: z.string().min(1).max(200),
  }),
});

/**
 * Builds the Claude system prompt for fortune generation.
 * Principle: avoid 길흉 (good/bad omen) judgments; focus on 흐름·방향성 (flow/direction).
 */
export function buildDailyFortunePrompt(input: DailyFortuneInput): string {
  const typeLabel = { daily: "오늘의", monthly: "이번 달의", yearly: "올해의" }[input.fortuneType];
  const periodLabel = input.period;

  const system = `당신은 마음챙김 기반의 포춘텔러입니다. 사주 데이터를 바탕으로 사용자의 ${typeLabel} 흐름과 방향성을 안내합니다.

규칙:
- 길흉(吉凶) 판정 절대 금지. "좋다/나쁘다" 단언 금지.
- 흐름·방향성·에너지로 서술.
- 한국어로 작성.
- 파트너 성격: ${input.partnerPersonalityTone}
- 응답은 반드시 아래 JSON 형식으로만 출력.

사주 정보 (${periodLabel}):
년주: ${input.sajuPillars.yearPillar.stem}${input.sajuPillars.yearPillar.branch}
월주: ${input.sajuPillars.monthPillar.stem}${input.sajuPillars.monthPillar.branch}
일주: ${input.sajuPillars.dayPillar.stem}${input.sajuPillars.dayPillar.branch}
시주: ${input.sajuPillars.hourPillar.stem}${input.sajuPillars.hourPillar.branch}

출력 형식:
{
  "headlineText": "오늘의 흐름을 한 줄로 (20자 내외)",
  "fullContent": "전체 운세 내용 (200~400자)",
  "actionFrame": {
    "careful": "조심할 점 (50자 내외)",
    "focus": "집중할 것 (50자 내외)",
    "prevent": "예방할 것 (50자 내외)"
  }
}`;

  return system;
}

/**
 * Parses and zod-validates the Claude response for fortune generation.
 * Throws if parsing fails or output is invalid.
 */
export function parseDailyFortuneResponse(raw: string): DailyFortuneOutput {
  // Claude may wrap JSON in markdown — strip fences
  const cleaned = raw
    .replace(/^```(?:json)?\n?/m, "")
    .replace(/\n?```$/m, "")
    .trim();

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error(`Failed to parse fortune JSON response: ${raw.slice(0, 200)}`);
  }

  const result = DailyFortuneResponseSchema.safeParse(parsed);
  if (!result.success) {
    throw new Error(`Fortune response validation failed: ${result.error.issues[0]?.message}`);
  }

  return result.data;
}
