import { z } from "zod";

export const EmotionTagSchema = z.object({
  emotion: z.enum(["happy", "sad", "angry", "fearful", "calm", "lethargic", "love"]),
  colorCode: z.string(),
  emoji: z.string(),
  customWord: z.string().nullable().optional(),
});

export const CreateJournalRequestSchema = z.object({
  toolType: z
    .enum(["journal", "letter", "self_compassion", "value_clarification"])
    .default("journal"),
  content: z.string().max(10000).default(""),
  emotionTags: z.array(EmotionTagSchema).max(3).default([]),
  dynamicPromptUsed: z.string().nullable().optional(),
  aiReferenceEnabled: z.boolean().default(true),
});

export const UpdateJournalRequestSchema = z.object({
  content: z.string().max(10000).optional(),
  emotionTags: z.array(EmotionTagSchema).max(3).optional(),
  aiReferenceEnabled: z.boolean().optional(),
});

export const JournalEmotionTagResponseSchema = z.object({
  id: z.string(),
  emotion: z.enum(["happy", "sad", "angry", "fearful", "calm", "lethargic", "love"]),
  colorCode: z.string(),
  emoji: z.string(),
  customWord: z.string().nullable(),
  taggedAt: z.string(),
});

export const JournalResponseSchema = z.object({
  id: z.string(),
  toolType: z.enum(["journal", "letter", "self_compassion", "value_clarification"]),
  content: z.string(),
  emotionTags: z.array(JournalEmotionTagResponseSchema),
  dynamicPromptUsed: z.string().nullable(),
  aiReferenceEnabled: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const JournalListQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().min(1).max(50).default(20),
});

export const JournalPromptResponseSchema = z.object({
  prompt: z.string(),
  toolType: z.enum(["journal", "letter", "self_compassion", "value_clarification"]),
});

export const JournalTreeNodeSchema = z.object({
  id: z.string(),
  keyword: z.string(),
  frequency: z.number(),
  recencyWeight: z.number(),
  lastSeenAt: z.string(),
});

export const JournalTreeEdgeSchema = z.object({
  id: z.string(),
  fromNodeId: z.string(),
  toNodeId: z.string(),
  coOccurrenceCount: z.number(),
});

export type CreateJournalRequest = z.infer<typeof CreateJournalRequestSchema>;
export type UpdateJournalRequest = z.infer<typeof UpdateJournalRequestSchema>;
export type JournalResponse = z.infer<typeof JournalResponseSchema>;
export type JournalListQuery = z.infer<typeof JournalListQuerySchema>;
export type JournalPromptResponse = z.infer<typeof JournalPromptResponseSchema>;
export type EmotionTag = z.infer<typeof EmotionTagSchema>;
