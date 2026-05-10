// api/scroll.api.ts — scroll of destiny endpoints
import { apiFetch } from "./client";

export async function getScroll(token: string) {
  return apiFetch<{ scroll: unknown }>("/scroll", { token });
}

export async function getScrollChapter(token: string, chapterId: string) {
  return apiFetch<{ chapter: unknown; pages: unknown[] }>(`/scroll/chapters/${chapterId}`, {
    token,
  });
}

export async function triggerScroll(token: string) {
  return apiFetch<{ ok: boolean }>("/scroll/trigger", { method: "POST", token });
}
