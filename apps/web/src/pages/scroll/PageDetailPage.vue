<template>
  <!-- P027: Scroll page detail (S-SD-3, S-SD-5) -->
  <!-- ADR: No content editing — user can only add emotion tag and reaction -->
  <div class="page-detail-page">
    <AppHeader />
    <div v-if="isLoading" class="page-detail-page__loading">
      <LoadingSpinner size="md" />
    </div>
    <template v-else-if="page">
      <ScrollPageBody
        :content="page.content"
        :chapter-title="chapterTitle"
        :created-at="page.createdAt"
      >
        <template #footer>
          <!-- Reaction / emotion tag -->
          <div class="page-detail-page__reaction">
            <p class="page-detail-page__reaction-label">{{ ko.scroll.leaveReaction }}</p>
            <EmotionPalette v-model="selectedEmotion" @update:model-value="saveReaction" />
          </div>
        </template>
      </ScrollPageBody>
    </template>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { apiFetch } from "../../api/client";
import { useAuthStore } from "../../stores/auth";

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();

const chapterId = route.params.chapterId as string;
const pageId = route.params.pageId as string;

interface ScrollPage {
  id: string;
  content: string;
  createdAt: string;
}

const page = ref<ScrollPage | null>(null);
const chapterTitle = ref("");
const isLoading = ref(true);
const selectedEmotion = ref<string | null>(null);

onMounted(async () => {
  if (!authStore.accessToken) return;
  try {
    const data = await apiFetch<{ page: ScrollPage; chapter: { title: string } }>(
      `/scroll/${chapterId}/${pageId}`,
      { token: authStore.accessToken }
    );
    page.value = data.page;
    chapterTitle.value = data.chapter?.title ?? "";
    // S-SD-3: auto-navigate to reflection page after reading
    setTimeout(() => {
      void router.push(`/scroll/reflection?chapterId=${chapterId}&pageId=${pageId}`);
    }, 8000);
  } catch {
    page.value = null;
  } finally {
    isLoading.value = false;
  }
});

async function saveReaction(emotion: string) {
  if (!authStore.accessToken) return;
  selectedEmotion.value = emotion;
  try {
    await apiFetch(`/scroll/${chapterId}/pages/${pageId}/reaction`, {
      method: "POST",
      body: JSON.stringify({ reaction: "positive", emotion }),
      token: authStore.accessToken,
    });
  } catch {
    // Best-effort
  }
}
</script>

<style scoped>
.page-detail-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--color-bg-base);
}

.page-detail-page__loading {
  display: flex;
  justify-content: center;
  padding: var(--spacing-16);
}

.page-detail-page__reaction {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-4);
}

.page-detail-page__reaction-label {
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  margin: 0;
}
</style>
