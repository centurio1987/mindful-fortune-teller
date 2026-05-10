import { z } from "zod";

export const SelectPartnerRequestSchema = z.object({
  speechTonePreference: z.enum(["formal", "casual"]),
});

export const SpeechToneRequestSchema = z.object({
  speechTone: z.enum(["formal", "casual"]),
  userInitiated: z.boolean(),
});

export const PartnerResponseSchema = z.object({
  id: z.string(),
  name: z.string(),
  nameEn: z.string(),
  description: z.string(),
  illustrationUrl: z.string(),
  personalityTone: z.string(),
});

export const SelectPartnerResponseSchema = z.object({
  partnerId: z.string(),
  partnerName: z.string(),
  speechTonePreference: z.enum(["formal", "casual"]),
  relationCreatedAt: z.string(),
});

export type SelectPartnerRequest = z.infer<typeof SelectPartnerRequestSchema>;
export type SpeechToneRequest = z.infer<typeof SpeechToneRequestSchema>;
export type PartnerResponse = z.infer<typeof PartnerResponseSchema>;
export type SelectPartnerResponse = z.infer<typeof SelectPartnerResponseSchema>;
