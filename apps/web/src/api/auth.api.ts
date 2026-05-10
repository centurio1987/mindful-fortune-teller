import type { LoginInput, RegisterInput } from "@wrtn/shared";
// api/auth.api.ts — auth endpoints
import { apiFetch } from "./client";

export async function register(data: RegisterInput) {
  // TODO: implement
  return apiFetch<{ ok: boolean }>("/auth/register", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function login(data: LoginInput) {
  // TODO: implement
  return apiFetch<{ accessToken: string; refreshToken: string }>("/auth/login", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function refresh(refreshToken: string) {
  // TODO: implement
  return apiFetch<{ accessToken: string }>("/auth/refresh", {
    method: "POST",
    body: JSON.stringify({ refreshToken }),
  });
}

export async function logout(token: string) {
  // TODO: implement
  return apiFetch<{ ok: boolean }>("/auth/logout", {
    method: "POST",
    token,
  });
}
