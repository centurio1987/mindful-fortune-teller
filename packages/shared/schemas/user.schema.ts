import { z } from "zod";

export const BasicInfoRequestSchema = z.object({
  name: z.string().nullable().optional(),
  birthDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  birthCalendarType: z.enum(["solar", "lunar"]).optional(),
  birthTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .nullable()
    .optional(),
  birthTimeUnknown: z.boolean().optional(),
  gender: z.enum(["male", "female", "other"]).optional(),
});

export const OnboardingStatusRequestSchema = z.object({
  step: z.enum(["partner_select", "intimacy", "basic_info", "mirror", "completed"]),
});

export const UserResponseSchema = z.object({
  id: z.string(),
  name: z.string().nullable(),
  birthDate: z.string().nullable(),
  birthCalendarType: z.enum(["solar", "lunar"]),
  birthTime: z.string().nullable(),
  birthTimeUnknown: z.boolean(),
  gender: z.enum(["male", "female", "other"]).nullable(),
  onboardingCompleted: z.boolean(),
  /** Current onboarding step — drives client-side resume routing per S-FC §이탈·재개. */
  onboardingStep: z.enum(["partner_select", "intimacy", "basic_info", "mirror", "completed"]),
  /** True once the user has been past P006 (mirror onboarding) — skip 포함. */
  mirrorOnboardingVisited: z.boolean(),
  speechTonePreference: z.enum(["formal", "casual"]),
  selectedPartner: z
    .object({
      id: z.string(),
      name: z.string(),
      illustrationUrl: z.string(),
    })
    .nullable(),
});

export type BasicInfoRequest = z.infer<typeof BasicInfoRequestSchema>;
export type OnboardingStatusRequest = z.infer<typeof OnboardingStatusRequestSchema>;
export type UserResponse = z.infer<typeof UserResponseSchema>;
