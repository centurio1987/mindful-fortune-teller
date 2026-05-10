import type { DailyFortune } from "@wrtn/shared";
// api/fortune.api.ts — fortune endpoints
import { apiFetch } from "./client";

export async function getTodayFortune(token: string) {
  // TODO: implement
  return apiFetch<{ headlineText: string; viewed: boolean }>("/fortune/today", { token });
}

export async function viewTodayFortune(token: string) {
  // TODO: implement
  return apiFetch<{ fullContent: string; actionFrame: object }>("/fortune/today/view", {
    method: "POST",
    token,
  });
}

export async function getMonthlyFortune(token: string) {
  // TODO: implement
  return apiFetch<{ fortune: DailyFortune | null }>("/fortune/monthly", { token });
}

export async function getYearlyFortune(token: string) {
  // TODO: implement
  return apiFetch<{ fortune: DailyFortune | null }>("/fortune/yearly", { token });
}
