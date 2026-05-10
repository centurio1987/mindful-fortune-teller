// apps/server/prompts/journal-prompt.ts — Claude prompt for dynamic journal writing prompts
// ADR: User PII (name, raw birth date) is NOT passed in prompts. Only anonymized context.
import { z } from "zod";

export type JournalToolType = "journal" | "letter" | "self_compassion" | "value_clarification";

export interface JournalPromptInput {
  toolType: JournalToolType;
  recentJournalSummary: string; // anonymized — "최근 직장 고민을 많이 썼음"
  memoryContext: string; // anonymized user context
}

export interface JournalPromptOutput {
  prompt: string;
  followUpQuestions: string[];
}

const TOOL_DESCRIPTIONS: Record<JournalToolType, string> = {
  journal: "자유 일지 — 오늘 하루의 생각·감정·경험을 있는 그대로 적는 공간",
  letter: "편지 쓰기 — 자신 또는 소중한 사람에게 쓰는 마음 속 편지",
  self_compassion: "자기 공감 — 비판 없이 자신을 위로하고 이해하는 글쓰기",
  value_clarification: "가치 명료화 — 내게 진짜 중요한 것이 무엇인지 탐색하는 글쓰기",
};

const JournalPromptResponseSchema = z.object({
  prompt: z.string().min(10),
  followUpQuestions: z.array(z.string()).min(1).max(3),
});

/**
 * Builds the Claude prompt to generate a dynamic journal writing prompt.
 * Personalised based on tool type, recent journals, and anonymized memory context.
 */
export function buildJournalPromptRequest(input: JournalPromptInput): string {
  const toolDesc = TOOL_DESCRIPTIONS[input.toolType];

  return `당신은 마음챙김 저널링 코치입니다. 사용자가 ${toolDesc}을 시작할 수 있도록 따뜻하고 개방적인 글쓰기 안내 문장을 생성해주세요.

도구 유형: ${input.toolType} — ${toolDesc}

${input.recentJournalSummary ? `최근 저널 맥락 (익명화): ${input.recentJournalSummary}` : ""}
${input.memoryContext ? `사용자 맥락 (익명화): ${input.memoryContext}` : ""}

규칙:
- 판단·평가 없이 탐색을 유도하는 열린 질문 형태로 작성
- 한국어, 따뜻하고 부드러운 어조
- 사용자 개인정보(이름, 생년월일 등) 언급 금지
- 너무 길지 않게 — 안내 문장은 2~3문장 이내
- 후속 질문은 1~3개, 각 질문은 한 문장으로

응답은 반드시 아래 JSON 형식으로만 출력합니다:
{
  "prompt": "오늘 글쓰기를 시작하는 안내 문장",
  "followUpQuestions": ["후속 질문 1", "후속 질문 2"]
}`;
}

/**
 * Parses and zod-validates Claude's journal prompt response.
 */
export function parseJournalPromptResponse(raw: string): JournalPromptOutput {
  const cleaned = raw
    .replace(/^```(?:json)?\n?/m, "")
    .replace(/\n?```$/m, "")
    .trim();

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    // Fallback: wrap raw text as prompt with no follow-ups
    return {
      prompt: raw.trim() || "오늘 마음 속에 있는 것을 자유롭게 써보세요.",
      followUpQuestions: ["지금 이 순간 가장 먼저 떠오르는 것은 무엇인가요?"],
    };
  }

  const result = JournalPromptResponseSchema.safeParse(parsed);
  if (!result.success) {
    const fallback = parsed as Record<string, unknown>;
    return {
      prompt:
        typeof fallback.prompt === "string"
          ? fallback.prompt
          : "오늘 마음 속에 있는 것을 자유롭게 써보세요.",
      followUpQuestions: ["지금 이 순간 가장 먼저 떠오르는 것은 무엇인가요?"],
    };
  }

  return result.data;
}
