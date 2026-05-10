import { z } from "zod";

// === 운세 응답 스키마 ===

export const TarotCardSchema = z.object({
  id: z.string(),
  cardName: z.string(),
  cardNameEn: z.string(),
  illustrationUrl: z.string(),
});

export const ActionFrameSchema = z.object({
  careful: z.string().nullable(),
  focus: z.string().nullable(),
  prevent: z.string().nullable(),
});

export const DailyFortuneResponseSchema = z.object({
  id: z.string(),
  fortuneType: z.enum(["daily", "monthly", "yearly"]),
  period: z.string(),
  headlineText: z.string(),
  fullContent: z.string().nullable(),
  tarotCard: TarotCardSchema.nullable(),
  actionFrame: ActionFrameSchema,
  viewed: z.boolean(),
  generatedAt: z.string(),
});

export const ViewFortuneResponseSchema = z.object({
  id: z.string(),
  fullContent: z.string(),
  actionFrame: ActionFrameSchema,
  aiGreeting: z.string(),
  viewedAt: z.string(),
});

// Legacy alias
export const FortuneQuerySchema = z.object({
  type: z.enum(["daily", "monthly", "yearly"]).default("daily"),
  period: z.string().optional(),
});

export type FortuneQuery = z.infer<typeof FortuneQuerySchema>;
export type DailyFortuneResponse = z.infer<typeof DailyFortuneResponseSchema>;
export type ViewFortuneResponse = z.infer<typeof ViewFortuneResponseSchema>;
