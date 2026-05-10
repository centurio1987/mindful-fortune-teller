// apps/server/prompts/scroll-page.ts — Claude prompt for scroll of destiny page generation
// ADR: User PII not included. Anonymized context only.
import { z } from "zod";

export interface ScrollPageInput {
  partnerName: string;
  partnerPersonalityTone: string;
  chapterTheme: string | null;
  chapterType: "prologue" | "main" | "sub";
  previousPages: Array<{ content: string; userReaction: string | null }>;
  triggerConversationSummary: string;
  memoryContext: string;
}

export interface ScrollPageOutput {
  content: string;
  branchingSection: string | null;
}

const ScrollPageResponseSchema = z.object({
  content: z.string().min(50),
  branchingSection: z.string().nullable(),
});

const THEME_GUIDE: Record<string, string> = {
  love: "사랑과 인간관계의 흐름",
  career: "일과 성장의 궤적",
  family: "가족과 뿌리의 이야기",
  self: "자기 자신을 향한 여정",
  etc: "삶의 다양한 결",
  prologue: "이 사람의 이야기가 시작되는 서두",
};

/**
 * Builds the Claude prompt for a new scroll of destiny page.
 * The page is written in the voice of the AI partner, as a literary narrative.
 */
export function buildScrollPagePrompt(input: ScrollPageInput): string {
  const themeGuide = input.chapterTheme
    ? (THEME_GUIDE[input.chapterTheme] ?? input.chapterTheme)
    : THEME_GUIDE.prologue;
  const isPrologue = input.chapterType === "prologue";

  const previousContext =
    input.previousPages.length > 0
      ? input.previousPages
          .map((p, i) => `[페이지 ${i + 1}]\n${p.content.slice(0, 200)}...`)
          .join("\n\n")
      : "(이 챕터의 첫 번째 페이지입니다)";

  return `당신은 AI 파트너 ${input.partnerName}입니다. 성격: ${input.partnerPersonalityTone}.

운명의 서 — ${isPrologue ? "서두 챕터" : `챕터 주제: ${themeGuide}`}

이 페이지는 사용자의 인생 이야기를 문학적 산문으로 기록하는 '운명의 서'의 한 장면입니다.
AI 파트너의 목소리로 쓰되, 사용자의 실제 경험과 감정을 바탕으로 합니다.

이전 페이지들:
${previousContext}

이번 대화에서 포착된 맥락:
${input.triggerConversationSummary || "(대화 맥락 없음)"}

사용자 맥락 (익명화):
${input.memoryContext || "(맥락 없음)"}

규칙:
- 2~4 단락의 따뜻한 문학적 산문으로 작성 (한국어)
- 개인정보(이름, 생년월일 등) 직접 언급 금지
- branchingSection: 이 시점에서 사용자에게 건네는 한 문장 (이야기의 갈래를 암시). ${isPrologue ? "null 가능" : "반드시 작성"}

응답은 반드시 아래 JSON 형식으로만 출력합니다:
{
  "content": "산문 본문 전문",
  "branchingSection": "갈래 한 문장 또는 null"
}`;
}

/**
 * Parses and zod-validates Claude's scroll page response.
 */
export function parseScrollPageResponse(raw: string): ScrollPageOutput {
  const cleaned = raw
    .replace(/^```(?:json)?\n?/m, "")
    .replace(/\n?```$/m, "")
    .trim();

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    // Fallback: treat whole response as content
    return {
      content: raw.trim() || "이야기가 조용히 펼쳐지기 시작했다.",
      branchingSection: null,
    };
  }

  const result = ScrollPageResponseSchema.safeParse(parsed);
  if (!result.success) {
    const fallback = parsed as Record<string, unknown>;
    return {
      content:
        typeof fallback.content === "string"
          ? fallback.content
          : raw.trim() || "이야기가 조용히 펼쳐지기 시작했다.",
      branchingSection:
        typeof fallback.branchingSection === "string" ? fallback.branchingSection : null,
    };
  }

  return result.data;
}
