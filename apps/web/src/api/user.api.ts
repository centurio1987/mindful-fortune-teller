import type { User } from "@wrtn/shared";
// api/user.api.ts — user endpoints
import { apiFetch } from "./client";

export async function getMe(token: string) {
  return apiFetch<User>("/users/me", { token });
}

export async function patchMe(token: string, data: Partial<User>) {
  return apiFetch<User>("/users/me", { method: "PATCH", body: JSON.stringify(data), token });
}

export async function postBasicInfo(token: string, data: unknown) {
  return apiFetch<{ ok: boolean }>("/users/me/basic-info", {
    method: "POST",
    body: JSON.stringify(data),
    token,
  });
}
