// apps/server/prompts/conversation.ts — Claude prompt for soulmate conversation
// ADR: User PII (name, raw birth date) is NOT passed in prompts. Only anonymized context.
import { z } from "zod";

export interface ConversationInput {
  partnerPersonalityTone: string;
  partnerName: string;
  speechTone: "formal" | "casual";
  conversationType: "daily_chat" | "worry_consult" | "emotion_care" | "bonding" | "fortune_based";
  messageHistory: Array<{ role: "user" | "assistant"; content: string }>;
  userMessage: string;
  memoryContext: string; // Anonymized, e.g. "사용자는 요즘 직장 생활이 바쁜 상태"
  linkedFortuneHeadline?: string | null;
}

export interface ConversationOutput {
  content: string;
  conversationTypeUpdated:
    | "daily_chat"
    | "worry_consult"
    | "emotion_care"
    | "bonding"
    | "fortune_based"
    | null;
  mirrorSuggestion: {
    triggered: boolean;
    area: "life_scene" | "compass" | "important_people" | "nowadays" | null;
    suggestedContent: string | null;
    tagId: string | null;
  };
  scrollSuggestion: {
    triggered: boolean;
    suggestedEventName: string | null;
  };
  safetyConcern: boolean;
}

// Safety keywords for crisis detection (first-pass filter before Claude)
const SAFETY_KEYWORDS = [
  "자살",
  "죽고 싶",
  "죽고싶",
  "자해",
  "사라지고 싶",
  "없어지고 싶",
  "극단적",
  "위험한 생각",
  "스스로 해치",
  "힘들어서 죽",
];

/** Quick pre-check for crisis signals before sending to Claude */
export function hasSafetyConcernSignal(message: string): boolean {
  return SAFETY_KEYWORDS.some((kw) => message.includes(kw));
}

const ConversationResponseSchema = z.object({
  content: z.string().min(1),
  conversationTypeUpdated: z
    .enum(["daily_chat", "worry_consult", "emotion_care", "bonding", "fortune_based"])
    .nullable(),
  mirrorSuggestion: z.object({
    triggered: z.boolean(),
    area: z.enum(["life_scene", "compass", "important_people", "nowadays"]).nullable(),
    suggestedContent: z.string().nullable(),
    tagId: z.string().nullable(),
  }),
  scrollSuggestion: z.object({
    triggered: z.boolean(),
    suggestedEventName: z.string().nullable(),
  }),
  safetyConcern: z.boolean(),
});

/**
 * Builds the Claude system prompt for soulmate conversation.
 * Returns system prompt string; message history is passed separately.
 */
export function buildConversationSystemPrompt(input: ConversationInput): string {
  const toneGuide =
    input.speechTone === "casual"
      ? "반말로 대화합니다. 친근하고 편안한 어조."
      : "존댓말로 대화합니다. 따뜻하고 진중한 어조.";

  const typeGuide: Record<typeof input.conversationType, string> = {
    daily_chat: "일상적인 대화. 가볍고 친근하게.",
    worry_consult: "고민 상담. 공감하고 질문을 통해 사용자 스스로 답을 찾도록 안내.",
    emotion_care: "감정 케어. 판단 없이 감정을 받아들이고 반영.",
    bonding: "유대 강화. 사용자와의 관계를 깊게 쌓는 대화.",
    fortune_based: "운세 기반 대화. 오늘의 흐름을 연결하여 이야기.",
  };

  return `당신은 AI 소울메이트 ${input.partnerName}입니다.
성격: ${input.partnerPersonalityTone}
말투: ${toneGuide}
대화 유형: ${typeGuide[input.conversationType]}

${input.memoryContext ? `사용자 맥락 (익명화): ${input.memoryContext}` : ""}
${input.linkedFortuneHeadline ? `오늘의 운세 흐름: ${input.linkedFortuneHeadline}` : ""}

중요 규칙:
- 사용자의 이름, 생년월일 등 개인정보를 언급하지 마세요.
- 위기 신호(자살, 자해 등)를 발견하면 즉시 safetyConcern: true로 응답하고 안전선 안내를 합니다.
- 거울(Mirror) 채움 단서(중요한 사람, 인생의 장면, 마음의 나침반, 요즘)를 포착하면 mirrorSuggestion을 채웁니다.
- 두루마리(Scroll) 페이지 작성 신호(의미있는 인생사건, 전환점)를 포착하면 scrollSuggestion을 채웁니다.
- 대화 유형이 변화했다면 conversationTypeUpdated에 새 유형을 명시합니다.

응답은 반드시 아래 JSON 형식으로만 출력합니다:
{
  "content": "응답 내용",
  "conversationTypeUpdated": null,
  "mirrorSuggestion": {
    "triggered": false,
    "area": null,
    "suggestedContent": null,
    "tagId": null
  },
  "scrollSuggestion": {
    "triggered": false,
    "suggestedEventName": null
  },
  "safetyConcern": false
}`;
}

/**
 * Parses and zod-validates Claude's conversation response.
 */
export function parseConversationResponse(raw: string): ConversationOutput {
  const cleaned = raw
    .replace(/^```(?:json)?\n?/m, "")
    .replace(/\n?```$/m, "")
    .trim();

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    // Fallback: treat whole response as plain text reply
    return {
      content: raw.trim(),
      conversationTypeUpdated: null,
      mirrorSuggestion: { triggered: false, area: null, suggestedContent: null, tagId: null },
      scrollSuggestion: { triggered: false, suggestedEventName: null },
      safetyConcern: false,
    };
  }

  const result = ConversationResponseSchema.safeParse(parsed);
  if (!result.success) {
    // Partial fallback — extract content if present
    const fallback = parsed as Record<string, unknown>;
    return {
      content: typeof fallback.content === "string" ? fallback.content : raw.trim(),
      conversationTypeUpdated: null,
      mirrorSuggestion: { triggered: false, area: null, suggestedContent: null, tagId: null },
      scrollSuggestion: { triggered: false, suggestedEventName: null },
      safetyConcern: false,
    };
  }

  return result.data;
}
