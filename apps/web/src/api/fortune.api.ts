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

export interface PeriodFortune {
  id: string;
  period: string;
  headlineText: string;
  fullContent: string;
  actionFrame: { careful: string; focus: string; prevent: string };
}

export async function getMonthlyFortune(token: string) {
  return apiFetch<PeriodFortune>("/fortune/monthly", { token });
}

export async function getYearlyFortune(token: string) {
  return apiFetch<PeriodFortune>("/fortune/yearly", { token });
}
