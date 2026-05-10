// api/notification.api.ts — notification endpoints
import { apiFetch } from "./client";

export async function getNotifications(token: string) {
  return apiFetch<{ notifications: unknown[] }>("/notifications", { token });
}

export async function markNotificationRead(token: string, id: string) {
  return apiFetch<{ ok: boolean }>(`/notifications/${id}/read`, { method: "PATCH", token });
}
