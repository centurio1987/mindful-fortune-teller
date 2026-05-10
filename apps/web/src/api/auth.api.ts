import type { LoginInput, RegisterInput } from "@wrtn/shared";
// api/auth.api.ts — auth endpoints
import { apiFetch } from "./client";

export async function register(data: RegisterInput) {
  return apiFetch<{
    userId: string;
    accessToken: string;
    refreshToken: string;
    onboardingCompleted: boolean;
    onboardingStep: "partner_select" | "intimacy" | "basic_info" | "mirror" | "completed";
    mirrorOnboardingVisited: boolean;
  }>("/auth/register", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function login(data: LoginInput) {
  return apiFetch<{
    accessToken: string;
    refreshToken: string;
    onboardingCompleted: boolean;
    onboardingStep: "partner_select" | "intimacy" | "basic_info" | "mirror" | "completed";
    mirrorOnboardingVisited: boolean;
  }>("/auth/login", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function refresh(refreshToken: string) {
  return apiFetch<{ accessToken: string; refreshToken: string }>("/auth/refresh", {
    method: "POST",
    body: JSON.stringify({ refreshToken }),
  });
}

export async function logout(token: string) {
  return apiFetch<{ ok: boolean }>("/auth/logout", {
    method: "POST",
    body: JSON.stringify({ refreshToken: "" }),
    token,
  });
}

/** Logout with refresh token for proper server-side invalidation */
export async function logoutWithRefreshToken(refreshToken: string, accessToken: string) {
  return apiFetch<{ ok: boolean }>("/auth/logout", {
    method: "POST",
    body: JSON.stringify({ refreshToken }),
    token: accessToken,
  });
}
