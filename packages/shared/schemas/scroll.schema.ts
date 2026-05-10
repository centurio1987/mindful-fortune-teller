import { z } from "zod";

export const ScrollPageResponseSchema = z.object({
  id: z.string(),
  chapterId: z.string(),
  content: z.string(),
  branchingSection: z.string(),
  userReaction: z.enum(["accept", "want_change", "silent"]).nullable(),
  userFeedback: z.string().nullable(),
  userEmotion: z.enum(["happy", "sad", "angry", "fearful", "calm", "lethargic", "love"]).nullable(),
  notificationSent: z.boolean(),
  createdAt: z.string(),
  readAt: z.string().nullable(),
});

export const ScrollChapterResponseSchema = z.object({
  id: z.string(),
  scrollId: z.string(),
  parentChapterId: z.string().nullable(),
  chapterType: z.enum(["prologue", "main", "sub"]),
  title: z.string(),
  theme: z.enum(["love", "career", "family", "self", "etc"]),
  chapterOrder: z.number(),
  pages: z.array(ScrollPageResponseSchema),
  createdAt: z.string(),
});

export const ScrollResponseSchema = z.object({
  id: z.string(),
  partnerId: z.string(),
  hasPrologueChapter: z.boolean(),
  chapters: z.array(ScrollChapterResponseSchema),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const TriggerScrollRequestSchema = z.object({
  sourceConversationId: z.string(),
  suggestedEventName: z.string().min(1).max(200),
});

// P027 supports "소감·감정 태그 남기기" (S-SD-5 step 4) — emotion tag alone is valid,
// reaction is the soul-reflection field set on P028. All three are optional/nullable so
// callers can update any subset.
export const PageReactionRequestSchema = z.object({
  reaction: z.enum(["accept", "want_change", "silent"]).nullable().optional(),
  feedback: z.string().max(500).nullable().optional(),
  emotion: z
    .enum(["happy", "sad", "angry", "fearful", "calm", "lethargic", "love"])
    .nullable()
    .optional(),
});

export type ScrollResponse = z.infer<typeof ScrollResponseSchema>;
export type ScrollChapterResponse = z.infer<typeof ScrollChapterResponseSchema>;
export type ScrollPageResponse = z.infer<typeof ScrollPageResponseSchema>;
export type TriggerScrollRequest = z.infer<typeof TriggerScrollRequestSchema>;
export type PageReactionRequest = z.infer<typeof PageReactionRequestSchema>;
