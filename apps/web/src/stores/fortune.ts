import type { DailyFortune } from "@wrtn/shared";
// stores/fortune.ts — fortune state (today / monthly / yearly)
import { defineStore } from "pinia";
import { ref } from "vue";

export const useFortuneStore = defineStore("fortune", () => {
  const todayFortune = ref<Partial<DailyFortune> | null>(null);
  const monthlyFortune = ref<DailyFortune | null>(null);
  const yearlyFortune = ref<DailyFortune | null>(null);

  function setTodayFortune(data: Partial<DailyFortune>) {
    // TODO: implement
    todayFortune.value = data;
  }

  function setMonthlyFortune(data: DailyFortune) {
    monthlyFortune.value = data;
  }

  function setYearlyFortune(data: DailyFortune) {
    yearlyFortune.value = data;
  }

  return {
    todayFortune,
    monthlyFortune,
    yearlyFortune,
    setTodayFortune,
    setMonthlyFortune,
    setYearlyFortune,
  };
});
