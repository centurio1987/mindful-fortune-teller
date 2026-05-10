import type { EmotionTag, Journal } from "@wrtn/shared";
// api/journal.api.ts — journal endpoints
// Bridge: frontend uses a single `emotionTag` (emotion key string), backend
// stores `emotionTags` (array of {emotion, colorCode, emoji, customWord}).
// Convert in/out at this boundary so the rest of the app can stay single-tag.
import { apiFetch } from "./client";

type EmotionKey = EmotionTag["emotion"];

const EMOTION_META: Record<EmotionKey, { colorCode: string; emoji: string }> = {
  happy: { colorCode: "#ffd700", emoji: "😊" },
  sad: { colorCode: "#6495ed", emoji: "😢" },
  angry: { colorCode: "#ff4500", emoji: "😠" },
  fearful: { colorCode: "#9370db", emoji: "😨" },
  calm: { colorCode: "#90ee90", emoji: "😌" },
  lethargic: { colorCode: "#a9a9a9", emoji: "😴" },
  love: { colorCode: "#ff69b4", emoji: "🥰" },
};

export type JournalView = Journal & { emotionTag: EmotionKey | null };

export interface JournalWritePayload {
  content?: string;
  // null clears the emotion; undefined leaves it untouched
  emotionTag?: EmotionKey | string | null;
  toolType?: Journal["toolType"];
  aiReferenceEnabled?: boolean;
}

function toView(j: Journal): JournalView {
  return { ...j, emotionTag: (j.emotionTags?.[0]?.emotion as EmotionKey) ?? null };
}

function toWire(payload: JournalWritePayload): Record<string, unknown> {
  const { emotionTag, ...rest } = payload;
  const wire: Record<string, unknown> = { ...rest };
  if (emotionTag === undefined) return wire;
  if (emotionTag === null) {
    wire.emotionTags = [];
    return wire;
  }
  const meta = EMOTION_META[emotionTag as EmotionKey];
  if (!meta) return wire;
  wire.emotionTags = [
    { emotion: emotionTag, colorCode: meta.colorCode, emoji: meta.emoji, customWord: null },
  ];
  return wire;
}

export async function getJournals(token: string) {
  const data = await apiFetch<{ journals: Journal[]; nextCursor: string | null }>("/journals", {
    token,
  });
  return { ...data, journals: data.journals.map(toView) };
}

export async function createJournal(token: string, data: JournalWritePayload) {
  const journal = await apiFetch<Journal>("/journals", {
    method: "POST",
    body: JSON.stringify(toWire(data)),
    token,
  });
  return toView(journal);
}

export async function getJournal(token: string, id: string) {
  const journal = await apiFetch<Journal>(`/journals/${id}`, { token });
  return toView(journal);
}

export async function updateJournal(token: string, id: string, data: JournalWritePayload) {
  const journal = await apiFetch<Journal>(`/journals/${id}`, {
    method: "PATCH",
    body: JSON.stringify(toWire(data)),
    token,
  });
  return toView(journal);
}

export async function deleteJournal(token: string, id: string) {
  return apiFetch<{ ok: boolean }>(`/journals/${id}`, { method: "DELETE", token });
}

export async function getJournalPrompt(token: string) {
  return apiFetch<{ prompt: string }>("/journals/prompt", { token });
}
