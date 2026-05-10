import { z } from "zod";

export const MirrorAreaEnum = z.enum(["important_people", "life_scene", "compass", "nowadays"]);

export const MirrorTagResponseSchema = z.object({
  id: z.string(),
  area: MirrorAreaEnum,
  content: z.string(),
  sourceType: z.enum(["user_direct", "ai_suggestion", "value_clarification"]),
  isActive: z.boolean(),
  userConfirmed: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const MirrorResponseSchema = z.object({
  id: z.string(),
  nickname: z.string().nullable(),
  selfIntroduction: z.string().nullable(),
  clarityScore: z.number(),
  tags: z.array(MirrorTagResponseSchema),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const UpdateMirrorTagsRequestSchema = z.object({
  tags: z.array(
    z.object({
      id: z.string().optional(),
      area: MirrorAreaEnum,
      content: z.string().min(1).max(200),
      sourceType: z
        .enum(["user_direct", "ai_suggestion", "value_clarification"])
        .default("user_direct"),
      isActive: z.boolean().default(true),
      userConfirmed: z.boolean().default(true),
    })
  ),
});

export const ConfirmMirrorTagRequestSchema = z.object({
  confirmed: z.boolean(),
});

export type MirrorResponse = z.infer<typeof MirrorResponseSchema>;
export type MirrorTagResponse = z.infer<typeof MirrorTagResponseSchema>;
export type UpdateMirrorTagsRequest = z.infer<typeof UpdateMirrorTagsRequestSchema>;
export type ConfirmMirrorTagRequest = z.infer<typeof ConfirmMirrorTagRequestSchema>;
