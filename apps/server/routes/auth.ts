import { LoginRequestSchema, RefreshRequestSchema, RegisterRequestSchema } from "@wrtn/shared";
import type { ErrorCode } from "@wrtn/shared";
// apps/server/routes/auth.ts — POST /auth/register, /auth/login, /auth/refresh, /auth/logout
import type { BunRequest } from "bun";
import { apiError, apiSuccess } from "../middleware/error";
import * as authService from "../services/auth-service";

export async function handleRegister(req: BunRequest): Promise<Response> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError("INVALID_INPUT", "Invalid JSON body", 400);
  }

  const parsed = RegisterRequestSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("INVALID_INPUT", parsed.error.issues[0]?.message ?? "Validation failed", 400);
  }

  try {
    const result = await authService.register(parsed.data);
    return apiSuccess(
      {
        userId: result.userId,
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
        onboardingCompleted: result.onboardingCompleted,
        onboardingStep: result.onboardingStep,
        mirrorOnboardingVisited: result.mirrorOnboardingVisited,
      },
      201
    );
  } catch (err) {
    const e = err as { code?: ErrorCode; status?: number; message?: string };
    return apiError(
      e.code ?? "INTERNAL_ERROR",
      e.message ?? "Registration failed",
      e.status ?? 500
    );
  }
}

export async function handleLogin(req: BunRequest): Promise<Response> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError("INVALID_INPUT", "Invalid JSON body", 400);
  }

  const parsed = LoginRequestSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("INVALID_INPUT", parsed.error.issues[0]?.message ?? "Validation failed", 400);
  }

  try {
    const result = await authService.login(parsed.data);
    return apiSuccess(
      {
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
        onboardingCompleted: result.onboardingCompleted,
        onboardingStep: result.onboardingStep,
        mirrorOnboardingVisited: result.mirrorOnboardingVisited,
      },
      200
    );
  } catch (err) {
    const e = err as { code?: ErrorCode; status?: number; message?: string };
    return apiError(e.code ?? "INVALID_CREDENTIALS", e.message ?? "Login failed", e.status ?? 401);
  }
}

export async function handleRefresh(req: BunRequest): Promise<Response> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError("INVALID_INPUT", "Invalid JSON body", 400);
  }

  const parsed = RefreshRequestSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("INVALID_INPUT", parsed.error.issues[0]?.message ?? "Validation failed", 400);
  }

  try {
    const result = await authService.refresh(parsed.data.refreshToken);
    return apiSuccess({ accessToken: result.accessToken, refreshToken: result.refreshToken }, 200);
  } catch (err) {
    const e = err as { code?: ErrorCode; status?: number; message?: string };
    return apiError(
      e.code ?? "INVALID_REFRESH_TOKEN",
      e.message ?? "Refresh failed",
      e.status ?? 401
    );
  }
}

export async function handleLogout(req: BunRequest): Promise<Response> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError("INVALID_INPUT", "Invalid JSON body", 400);
  }

  const parsed = RefreshRequestSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("INVALID_INPUT", "refreshToken is required", 400);
  }

  authService.logout(parsed.data.refreshToken);
  return apiSuccess(null, 200);
}
