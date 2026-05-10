import type { Journal } from "@wrtn/shared";
// api/journal.api.ts — journal endpoints
import { apiFetch } from "./client";

export async function getJournals(token: string) {
  return apiFetch<{ journals: Journal[] }>("/journals", { token });
}

export async function createJournal(token: string, data: Partial<Journal>) {
  return apiFetch<Journal>("/journals", { method: "POST", body: JSON.stringify(data), token });
}

export async function getJournal(token: string, id: string) {
  return apiFetch<Journal>(`/journals/${id}`, { token });
}

export async function updateJournal(token: string, id: string, data: Partial<Journal>) {
  return apiFetch<Journal>(`/journals/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
    token,
  });
}

export async function deleteJournal(token: string, id: string) {
  return apiFetch<{ ok: boolean }>(`/journals/${id}`, { method: "DELETE", token });
}

export async function getJournalPrompt(token: string) {
  return apiFetch<{ prompt: string }>("/journals/prompt", { token });
}
