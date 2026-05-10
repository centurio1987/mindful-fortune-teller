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
            <EmotionPalette v-model="selectedEmotion" @update:model-value="saveReaction" />
          </div>
        </template>
      </ScrollPageBody>
      <!-- S-SD-3: manual navigation to reflection page — user-initiated only -->
      <div class="page-detail-page__bottom">
        <button type="button" class="page-detail-page__reflection-btn" @click="goToReflection">
          {{ ko.scroll.goToReflection }}
        </button>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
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
  userEmotion: string | null;
}

const page = ref<ScrollPage | null>(null);
const chapterTitle = ref("");
const isLoading = ref(true);
const selectedEmotion = ref<string | null>(null);

onMounted(async () => {
  if (!authStore.accessToken) return;
  try {
    const data = await apiFetch<{ page: ScrollPage; chapterTitle: string }>(
      `/scroll/pages/${pageId}`,
      { token: authStore.accessToken }
    );
    page.value = data.page;
    chapterTitle.value = data.chapterTitle ?? "";
    selectedEmotion.value = data.page.userEmotion ?? null;
  } catch {
    page.value = null;
  } finally {
    isLoading.value = false;
  }
});

function goBack() {
  router.back();
}

// S-SD-3: user explicitly confirms before moving to reflection page
function goToReflection() {
  void router.push(`/scroll/reflection?chapterId=${chapterId}&pageId=${pageId}`);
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

.page-detail-page__bottom {
  display: flex;
  justify-content: center;
  padding: var(--spacing-6) var(--spacing-4) var(--spacing-8);
  margin-top: auto;
}

.page-detail-page__reflection-btn {
  padding: var(--spacing-4) var(--spacing-8);
  background: var(--color-accent-gold);
  border: none;
  border-radius: var(--radius-pill);
  color: var(--color-bg-base);
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  cursor: pointer;
  transition: opacity var(--transition-base);
}

.page-detail-page__reflection-btn:hover {
  opacity: 0.85;
}
</style>
