// apps/server/services/fortune-service.ts — fortune business logic + manse integration
// ADR: Pre-generate policy — generate fortune immediately after basic-info save,
//      then again on midnight+first-request. GET /fortune/today never calls Claude directly.
import Anthropic from "@anthropic-ai/sdk";
import { getSajuPillars } from "@wrtn/manse";
import type { DailyFortune } from "@wrtn/shared";
import { buildDailyFortunePrompt, parseDailyFortuneResponse } from "../prompts/daily-fortune";
import * as fortuneRepo from "../repositories/fortune-repo";
import * as partnerRepo from "../repositories/partner-repo";
import * as userRepo from "../repositories/user-repo";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

function todayPeriod(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Seoul" });
}
function monthPeriod(): string {
  return todayPeriod().slice(0, 7); // YYYY-MM
}
function yearPeriod(): string {
  return todayPeriod().slice(0, 4); // YYYY
}

async function callClaudeForFortune(
  userId: string,
  partnerId: string,
  fortuneType: "daily" | "monthly" | "yearly",
  period: string
): Promise<DailyFortune> {
  const user = userRepo.findById(userId);
  if (!user) throw new Error(`User not found: ${userId}`);
  if (!user.birthDate) throw new Error("User has no birth date saved");

  // Get partner personality tone for prompt
  const partner = partnerRepo.findById(partnerId);
  const partnerTone = partner?.personalityTone ?? "따뜻하고 공감적";

  // Compute saju pillars (no PII in prompt — only pillars)
  const sajuResult = getSajuPillars({
    date: user.birthDate,
    time: user.birthTime ?? "12:00",
    isLunar: user.birthCalendarType === "lunar",
  });

  fortuneRepo.seedFortuneCardsIfEmpty();
  // Pick tarot card: day of year mod 22
  const doy = Math.floor(
    (Date.now() - new Date(`${period.slice(0, 4)}-01-01`).getTime()) / 86400000
  );
  const arcanaNum = doy % 22;
  const card = fortuneRepo.findCardByArcanaNumber(arcanaNum);

  const prompt = buildDailyFortunePrompt({
    sajuPillars: {
      yearPillar: sajuResult.yearPillar,
      monthPillar: sajuResult.monthPillar,
      dayPillar: sajuResult.dayPillar,
      hourPillar: sajuResult.hourPillar,
    },
    fortuneType,
    period,
    partnerPersonalityTone: partnerTone,
  });

  const message = await anthropic.messages.create({
    model: "claude-opus-4-5",
    max_tokens: 1024,
    messages: [{ role: "user", content: prompt }],
  });

  const rawText = message.content
    .filter((b) => b.type === "text")
    .map((b) => (b as { type: "text"; text: string }).text)
    .join("");

  const output = parseDailyFortuneResponse(rawText);

  return fortuneRepo.create({
    id: crypto.randomUUID(),
    userId,
    partnerId,
    fortuneType,
    period,
    sajuData: { pillars: sajuResult, computedAt: new Date().toISOString() },
    tarotCardId: card?.id ?? null,
    headlineText: output.headlineText,
    fullContent: output.fullContent,
    actionFrameCareful: output.actionFrame.careful,
    actionFrameFocus: output.actionFrame.focus,
    actionFramePrevent: output.actionFrame.prevent,
  });
}

/**
 * Pre-generates fortune immediately after basic info is saved (data-flow.md §3).
 * Runs as fire-and-forget from user route.
 */
export async function preGenerateFortune(userId: string): Promise<void> {
  const user = userRepo.findById(userId);
  if (!user?.birthDate || !user.selectedPartnerId) return;

  const period = todayPeriod();
  const existing = fortuneRepo.findToday(userId);
  if (existing) return; // Already generated for today

  await callClaudeForFortune(userId, user.selectedPartnerId, "daily", period);
}

/**
 * Returns today's fortune for the user (headline only — no Claude call).
 * Pre-generate should have already run.
 */
export async function getTodayFortune(userId: string): Promise<DailyFortune | null> {
  return fortuneRepo.findToday(userId);
}

/**
 * Marks fortune as viewed and returns full content.
 */
export async function viewTodayFortune(userId: string): Promise<DailyFortune> {
  const fortune = fortuneRepo.findToday(userId);
  if (!fortune) {
    throw Object.assign(new Error("Fortune not found"), { code: "FORTUNE_NOT_FOUND", status: 404 });
  }
  return fortuneRepo.markViewed(fortune.id);
}

/**
 * Returns (or generates) the monthly fortune.
 */
export async function getMonthlyFortune(userId: string): Promise<DailyFortune | null> {
  const user = userRepo.findById(userId);
  if (!user?.selectedPartnerId) return null;
  const period = monthPeriod();
  const existing = fortuneRepo.findMonthly(userId, period);
  if (existing) return existing;
  // Generate if not exists
  return callClaudeForFortune(userId, user.selectedPartnerId, "monthly", period);
}

/**
 * Returns (or generates) the yearly fortune.
 */
export async function getYearlyFortune(userId: string): Promise<DailyFortune | null> {
  const user = userRepo.findById(userId);
  if (!user?.selectedPartnerId) return null;
  const period = yearPeriod();
  const existing = fortuneRepo.findYearly(userId, period);
  if (existing) return existing;
  return callClaudeForFortune(userId, user.selectedPartnerId, "yearly", period);
}
