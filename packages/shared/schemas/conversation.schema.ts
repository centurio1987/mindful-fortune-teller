import { z } from "zod";

export const CreateConversationRequestSchema = z.object({
  conversationType: z.enum([
    "daily_chat",
    "worry_consult",
    "emotion_care",
    "bonding",
    "fortune_based",
  ]),
  linkedFortuneId: z.string().nullable().optional(),
});

export const SendMessageRequestSchema = z.object({
  content: z.string().min(1).max(2000),
});

export const MessagesQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().min(1).max(100).default(30),
});

export const MirrorSuggestionSchema = z.object({
  triggered: z.boolean(),
  area: z.enum(["life_scene", "compass", "important_people", "nowadays"]).nullable(),
  suggestedContent: z.string().nullable(),
  tagId: z.string().nullable(),
});

export const ScrollSuggestionSchema = z.object({
  triggered: z.boolean(),
  suggestedEventName: z.string().nullable(),
});

export const MessageSchema = z.object({
  id: z.string(),
  role: z.enum(["user", "ai"]),
  content: z.string(),
  isMemoryQuote: z.boolean(),
  quotedMemoryId: z.string().nullable(),
  sentAt: z.string(),
});

export const SendMessageResponseSchema = z.object({
  userMessage: MessageSchema,
  aiMessage: MessageSchema,
  conversationTypeUpdated: z
    .enum(["daily_chat", "worry_consult", "emotion_care", "bonding", "fortune_based"])
    .nullable(),
  mirrorSuggestion: MirrorSuggestionSchema,
  scrollSuggestion: ScrollSuggestionSchema,
  safetyConcern: z.boolean(),
});

export type CreateConversationRequest = z.infer<typeof CreateConversationRequestSchema>;
export type SendMessageRequest = z.infer<typeof SendMessageRequestSchema>;
export type MessagesQuery = z.infer<typeof MessagesQuerySchema>;
export type SendMessageResponse = z.infer<typeof SendMessageResponseSchema>;
export type MirrorSuggestion = z.infer<typeof MirrorSuggestionSchema>;
export type ScrollSuggestion = z.infer<typeof ScrollSuggestionSchema>;
