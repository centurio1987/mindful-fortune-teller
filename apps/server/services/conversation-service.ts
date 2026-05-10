// apps/server/services/conversation-service.ts — conversation business logic + Claude integration
// ADR: Safety concern check happens FIRST, before any other branching (data-flow.md §2 alt).
import Anthropic from "@anthropic-ai/sdk";
import type { Conversation, Message } from "@wrtn/shared";
import {
  buildConversationSystemPrompt,
  hasSafetyConcernSignal,
  parseConversationResponse,
} from "../prompts/conversation";
import type { ConversationOutput } from "../prompts/conversation";
import * as conversationRepo from "../repositories/conversation-repo";
import * as partnerRepo from "../repositories/partner-repo";
import * as userRepo from "../repositories/user-repo";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const SAFETY_RESPONSE =
  "지금 많이 힘드신 것 같아요. 혼자 감당하기 너무 힘든 감정이 느껴질 때는, 정신건강 위기상담 전화 1577-0199 (24시간)로 연락해보세요. 당신 곁에 있을게요.";

export interface SendMessageResult {
  userMessage: Message;
  aiMessage: Message;
  conversationTypeUpdated: Conversation["conversationType"] | null;
  mirrorSuggestion: ConversationOutput["mirrorSuggestion"];
  scrollSuggestion: ConversationOutput["scrollSuggestion"];
  safetyConcern: boolean;
}

/** Creates a new conversation session. */
export async function createConversation(
  userId: string,
  conversationType: Conversation["conversationType"],
  linkedFortuneId: string | null
): Promise<Conversation> {
  const user = userRepo.findById(userId);
  if (!user?.selectedPartnerId) {
    throw Object.assign(new Error("No partner selected"), {
      code: "PARTNER_NOT_FOUND",
      status: 404,
    });
  }

  return conversationRepo.createConversation({
    id: crypto.randomUUID(),
    userId,
    partnerId: user.selectedPartnerId,
    conversationType,
    linkedFortuneId,
  });
}

/**
 * Sends a user message and generates an AI response.
 * Safety concern check is always first (data-flow.md §2 alt).
 * ADR: Mirror/Scroll triggers come from Claude response parsing, not separate detection service.
 */
export async function sendMessage(
  conversationId: string,
  userId: string,
  content: string
): Promise<SendMessageResult> {
  const conv = conversationRepo.findConversationById(conversationId);
  if (!conv) {
    throw Object.assign(new Error("Conversation not found"), {
      code: "CONVERSATION_NOT_FOUND",
      status: 404,
    });
  }
  if (conv.userId !== userId) {
    throw Object.assign(new Error("Not authorized"), { code: "AUTH_INVALID", status: 403 });
  }
  if (conv.status === "ended") {
    throw Object.assign(new Error("Conversation has ended"), {
      code: "CONVERSATION_ENDED",
      status: 410,
    });
  }

  // 1. Save user message
  const userMessage = conversationRepo.saveMessage({
    id: crypto.randomUUID(),
    conversationId,
    role: "user",
    content,
  });

  // 2. SAFETY FIRST — pre-check before Claude call (data-flow.md §2 alt)
  const quickSafety = hasSafetyConcernSignal(content);
  if (quickSafety) {
    const aiMessage = conversationRepo.saveMessage({
      id: crypto.randomUUID(),
      conversationId,
      role: "ai",
      content: SAFETY_RESPONSE,
    });
    // No Mirror/Scroll triggers on safety response
    return {
      userMessage,
      aiMessage,
      conversationTypeUpdated: null,
      mirrorSuggestion: { triggered: false, area: null, suggestedContent: null, tagId: null },
      scrollSuggestion: { triggered: false, suggestedEventName: null },
      safetyConcern: true,
    };
  }

  // 3. Build context for Claude
  const _user = userRepo.findById(userId);
  const partner = partnerRepo.findById(conv.partnerId);
  const relation = partnerRepo.findRelationByUserId(userId);
  const recentMessages = conversationRepo.getRecentMessages(conversationId, 20);

  const memoryContext = ""; // Memory context built from UserMemory in Phase 2 (memory service)

  const systemPrompt = buildConversationSystemPrompt({
    partnerPersonalityTone: partner?.personalityTone ?? "따뜻하고 공감적",
    partnerName: partner?.name ?? "AI",
    speechTone: relation?.currentSpeechTone ?? "formal",
    conversationType: conv.conversationType,
    messageHistory: recentMessages.slice(0, -1).map((m) => ({
      role: m.role === "user" ? "user" : "assistant",
      content: m.content,
    })),
    userMessage: content,
    memoryContext,
  });

  // 4. Call Claude
  const apiMessages = [
    ...recentMessages.slice(0, -1).map((m) => ({
      role: m.role === "user" ? ("user" as const) : ("assistant" as const),
      content: m.content,
    })),
    { role: "user" as const, content },
  ];

  let output: ConversationOutput;
  try {
    const response = await anthropic.messages.create({
      model: "claude-opus-4-5",
      max_tokens: 1024,
      system: systemPrompt,
      messages: apiMessages,
    });

    const rawText = response.content
      .filter((b) => b.type === "text")
      .map((b) => (b as { type: "text"; text: string }).text)
      .join("");

    output = parseConversationResponse(rawText);
  } catch (err) {
    // Claude API failure — return graceful fallback
    output = {
      content: "잠시 연결이 어려워요. 조금 있다가 다시 이야기해요.",
      conversationTypeUpdated: null,
      mirrorSuggestion: { triggered: false, area: null, suggestedContent: null, tagId: null },
      scrollSuggestion: { triggered: false, suggestedEventName: null },
      safetyConcern: false,
    };
    console.error("[conversation] Claude API error", (err as Error).message);
  }

  // 5. Final safety check from Claude's judgment
  if (output.safetyConcern) {
    const aiMessage = conversationRepo.saveMessage({
      id: crypto.randomUUID(),
      conversationId,
      role: "ai",
      content: SAFETY_RESPONSE,
    });
    return {
      userMessage,
      aiMessage,
      conversationTypeUpdated: null,
      mirrorSuggestion: { triggered: false, area: null, suggestedContent: null, tagId: null },
      scrollSuggestion: { triggered: false, suggestedEventName: null },
      safetyConcern: true,
    };
  }

  // 6. Save AI message
  const aiMessage = conversationRepo.saveMessage({
    id: crypto.randomUUID(),
    conversationId,
    role: "ai",
    content: output.content,
  });

  // 7. Update conversation type if Claude detected a change
  if (output.conversationTypeUpdated && output.conversationTypeUpdated !== conv.conversationType) {
    conversationRepo.updateConversationType(conversationId, output.conversationTypeUpdated);
  }

  // 8. Increment partner interaction count
  partnerRepo.incrementConversationCount(userId);

  return {
    userMessage,
    aiMessage,
    conversationTypeUpdated: output.conversationTypeUpdated,
    mirrorSuggestion: output.mirrorSuggestion,
    scrollSuggestion: output.scrollSuggestion,
    safetyConcern: false,
  };
}
