<template>
  <!-- P026: Chapter list (S-SD-5) -->
  <div class="chapters-page">
    <AppHeader :title="ko.scroll.chapters">
      <template #left>
        <button type="button" class="chapters-page__back" :aria-label="ko.common.back" @click="router.back()">‹</button>
      </template>
    </AppHeader>
    <main class="chapters-page__main">
      <div v-if="isLoading" class="chapters-page__loading">
        <LoadingSpinner size="md" />
      </div>
      <ul v-else class="chapters-page__list">
        <li
          v-for="chapter in allChapters"
          :key="chapter.id"
          class="chapters-page__chapter"
        >
          <button
            type="button"
            class="chapters-page__chapter-btn"
            @click="selectChapter(chapter.id)"
          >
            <span class="chapters-page__chapter-title">{{ chapter.title }}</span>
            <span class="chapters-page__chapter-count">{{ chapter.pages?.length ?? 0 }}페이지</span>
          </button>
        </li>
      </ul>
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from "vue";
import { useRouter } from "vue-router";
import { useScroll } from "../../composables/useScroll";
import { ko } from "../../copy/ko";

const router = useRouter();
const { scroll, isLoading, loadScroll } = useScroll();

interface ScrollChapter {
  id: string;
  title: string;
  pages?: { id: string }[];
}

const allChapters = computed<ScrollChapter[]>(() => {
  const s = scroll.value as { chapters?: ScrollChapter[] } | null;
  return s?.chapters ?? [];
});

onMounted(() => loadScroll());

// Navigate to first page of the chapter (S-SD-5: chapter → first page entry)
function selectChapter(chapterId: string) {
  const chapter = allChapters.value.find((c) => c.id === chapterId);
  const firstPageId = chapter?.pages?.[0]?.id;
  if (firstPageId) {
    void router.push(`/scroll/${chapterId}/${firstPageId}`);
  } else {
    // Chapter has no pages yet — go back to scroll main
    void router.push("/scroll");
  }
}
</script>

<style scoped>
.chapters-page__back {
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

.chapters-page__back:hover {
  color: var(--color-accent-gold);
}

.chapters-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--color-bg-base);
}

.chapters-page__main {
  flex: 1;
  padding: var(--spacing-4) var(--spacing-6);
}

.chapters-page__loading {
  display: flex;
  justify-content: center;
  padding: var(--spacing-12);
}

.chapters-page__list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-3);
}

.chapters-page__chapter-btn {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--spacing-5) var(--spacing-6);
  background: var(--color-bg-surface);
  border: 1px solid rgba(232, 199, 126, 0.08);
  border-radius: var(--radius-base);
  cursor: pointer;
  transition: border-color var(--transition-base);
}

.chapters-page__chapter-btn:hover {
  border-color: rgba(232, 199, 126, 0.2);
}

.chapters-page__chapter-title {
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  color: var(--color-text-primary);
}

.chapters-page__chapter-count {
  font-family: var(--font-family-display);
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}
</style>
