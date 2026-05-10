// composables/useScroll.ts — scroll of destiny composable
import { computed, ref } from "vue";
import * as scrollApi from "../api/scroll.api";
import { useAuthStore } from "../stores/auth";
import { useScrollStore } from "../stores/scroll";

export function useScroll() {
  const scrollStore = useScrollStore();
  const authStore = useAuthStore();

  const scroll = computed(() => scrollStore.scroll);
  const activeChapter = computed(() => scrollStore.activeChapter);
  const isLoading = ref(false);
  const error = ref<string | null>(null);

  async function loadScroll(): Promise<void> {
    if (!authStore.accessToken) return;
    isLoading.value = true;
    error.value = null;
    try {
      const { scroll } = await scrollApi.getScroll(authStore.accessToken);
      if (scroll)
        scrollStore.setScroll(scroll as unknown as Parameters<typeof scrollStore.setScroll>[0]);
    } catch (e) {
      error.value = e instanceof Error ? e.message : "운명의 서를 불러오지 못했어요";
    } finally {
      isLoading.value = false;
    }
  }

  async function loadChapter(chapterId: string): Promise<void> {
    if (!authStore.accessToken) return;
    isLoading.value = true;
    error.value = null;
    try {
      const { chapter } = await scrollApi.getScrollChapter(authStore.accessToken, chapterId);
      if (chapter)
        scrollStore.setActiveChapter(
          chapter as unknown as Parameters<typeof scrollStore.setActiveChapter>[0]
        );
    } catch (e) {
      error.value = e instanceof Error ? e.message : "챕터를 불러오지 못했어요";
    } finally {
      isLoading.value = false;
    }
  }

  return { scroll, activeChapter, isLoading, error, loadScroll, loadChapter };
}
