<template>
  <!-- P027: Scroll page detail (S-SD-3, S-SD-5) -->
  <!-- ADR: No content editing — user can only add emotion tag and reaction -->
  <div class="page-detail-page">
    <AppHeader>
      <template #left>
        <button type="button" class="page-detail-page__back" :aria-label="ko.common.back" @click="goBack">‹</button>
      </template>
    </AppHeader>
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
import { onMounted, onUnmounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { apiFetch } from "../../api/client";
import { useAuthStore } from "../../stores/auth";
import { ko } from "../../copy/ko";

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
let reflectionTimer: ReturnType<typeof setTimeout> | null = null;

onMounted(async () => {
  if (!authStore.accessToken) return;
  try {
    const data = await apiFetch<{ page: ScrollPage; chapterTitle: string }>(
      `/scroll/pages/${pageId}`,
      { token: authStore.accessToken }
    );
    page.value = data.page;
    chapterTitle.value = data.chapterTitle ?? "";
    // S-SD-3: auto-navigate to reflection page after reading
    reflectionTimer = setTimeout(() => {
      void router.push(`/scroll/reflection?chapterId=${chapterId}&pageId=${pageId}`);
    }, 8000);
  } catch {
    page.value = null;
  } finally {
    isLoading.value = false;
  }
});

onUnmounted(() => {
  if (reflectionTimer !== null) clearTimeout(reflectionTimer);
});

function goBack() {
  if (reflectionTimer !== null) clearTimeout(reflectionTimer);
  router.back();
}

// S-SD-5 #4: P027 only saves the emotion tag. The soul-reflection (accept/want_change/silent)
// is captured separately on P028 — sending it here would overwrite a later choice.
async function saveReaction(emotion: string) {
  if (!authStore.accessToken) return;
  selectedEmotion.value = emotion;
  try {
    await apiFetch(`/scroll/pages/${pageId}/reaction`, {
      method: "POST",
      body: JSON.stringify({ emotion }),
      token: authStore.accessToken,
    });
  } catch {
    // Best-effort
  }
}
</script>

<style scoped>
.page-detail-page__back {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.5rem;
  height: 2.5rem;
  background: none;
  border: none;
  color: var(--color-text-secondary);
  font-size: var(--font-size-xl);
  cursor: pointer;
  transition: color var(--transition-base);
}

.page-detail-page__back:hover {
  color: var(--color-accent-gold);
}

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
