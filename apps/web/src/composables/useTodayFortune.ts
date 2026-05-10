// composables/useTodayFortune.ts — today fortune composable
import { computed, ref } from "vue";
import { ApiError } from "../api/client";
import * as fortuneApi from "../api/fortune.api";
import { useAuthStore } from "../stores/auth";
import { useFortuneStore } from "../stores/fortune";

export function useTodayFortune() {
  const fortuneStore = useFortuneStore();
  const authStore = useAuthStore();

  const todayFortune = computed(() => fortuneStore.todayFortune);
  const isLoading = ref(false);
  const error = ref<string | null>(null);

  async function loadTodayFortune(): Promise<void> {
    if (!authStore.accessToken) return;
    isLoading.value = true;
    error.value = null;
    try {
      const data = await fortuneApi.getTodayFortune(authStore.accessToken);
      fortuneStore.setTodayFortune(data);
    } catch (e) {
      // FORTUNE_NOT_FOUND means basic info not set yet — show empty card, not an error
      if (e instanceof ApiError && e.code === "FORTUNE_NOT_FOUND") return;
      error.value = e instanceof Error ? e.message : "운세를 불러오지 못했어요";
    } finally {
      isLoading.value = false;
    }
  }

  async function revealFortune(): Promise<void> {
    if (!authStore.accessToken) return;
    isLoading.value = true;
    error.value = null;
    try {
      const data = await fortuneApi.viewTodayFortune(authStore.accessToken);
      fortuneStore.setTodayFortune({ ...fortuneStore.todayFortune, ...data, viewed: true });
    } catch (e) {
      error.value = e instanceof Error ? e.message : "운세를 열람하지 못했어요";
    } finally {
      isLoading.value = false;
    }
  }

  return { todayFortune, isLoading, error, loadTodayFortune, revealFortune };
}
