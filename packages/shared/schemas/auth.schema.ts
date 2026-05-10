import { z } from "zod";

// === 요청 스키마 ===

export const RegisterRequestSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export const LoginRequestSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const RefreshRequestSchema = z.object({
  refreshToken: z.string().min(1),
});

// === 응답 스키마 ===

export const RegisterResponseSchema = z.object({
  userId: z.string(),
  accessToken: z.string(),
  refreshToken: z.string(),
  onboardingCompleted: z.boolean(),
});

export const LoginResponseSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  onboardingCompleted: z.boolean(),
  onboardingStep: z.enum(["partner_select", "intimacy", "basic_info", "mirror", "completed"]),
});

export const RefreshResponseSchema = z.object({
  accessToken: z.string(),
});

// === 파생 타입 ===

export type RegisterRequest = z.infer<typeof RegisterRequestSchema>;
export type LoginRequest = z.infer<typeof LoginRequestSchema>;
export type RefreshRequest = z.infer<typeof RefreshRequestSchema>;
export type RegisterResponse = z.infer<typeof RegisterResponseSchema>;
export type LoginResponse = z.infer<typeof LoginResponseSchema>;
export type RefreshResponse = z.infer<typeof RefreshResponseSchema>;

// Legacy aliases (하위 호환)
export const RegisterInputSchema = RegisterRequestSchema;
export const LoginInputSchema = LoginRequestSchema;
export type RegisterInput = RegisterRequest;
export type LoginInput = LoginRequest;
