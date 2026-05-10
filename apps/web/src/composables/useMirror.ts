// composables/useMirror.ts — mirror composable
import { computed, ref } from "vue";
import * as mirrorApi from "../api/mirror.api";
import { useAuthStore } from "../stores/auth";
import { useMirrorStore } from "../stores/mirror";

export function useMirror() {
  const mirrorStore = useMirrorStore();
  const authStore = useAuthStore();

  const mirror = computed(() => mirrorStore.mirror);
  const isLoading = ref(false);
  const error = ref<string | null>(null);

  async function loadMirror(): Promise<void> {
    if (!authStore.accessToken) return;
    isLoading.value = true;
    error.value = null;
    try {
      const mirrorData = await mirrorApi.getMirror(authStore.accessToken);
      if (mirrorData)
        mirrorStore.setMirror(mirrorData as unknown as Parameters<typeof mirrorStore.setMirror>[0]);
    } catch (e) {
      error.value = e instanceof Error ? e.message : "거울을 불러오지 못했어요";
    } finally {
      isLoading.value = false;
    }
  }

  async function updateTags(tags: unknown[]): Promise<void> {
    if (!authStore.accessToken) return;
    await mirrorApi.updateMirrorTags(authStore.accessToken, tags);
    await loadMirror();
  }

  return { mirror, isLoading, error, loadMirror, updateTags };
}
