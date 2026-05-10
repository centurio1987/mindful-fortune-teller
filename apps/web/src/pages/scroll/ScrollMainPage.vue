<template>
  <!-- P025: Scroll main — time flows top→bottom (두루마리형, S-SD-5) -->
  <div class="scroll-main-page">
    <AppHeader :title="ko.scroll.title">
      <template #left>
        <button type="button" class="scroll-main-page__back" :aria-label="ko.common.back" @click="router.back()">‹</button>
      </template>
    </AppHeader>
    <main class="scroll-main-page__main">
      <div v-if="isLoading" class="scroll-main-page__loading">
        <LoadingSpinner size="md" />
      </div>
      <div v-else-if="!scroll" class="scroll-main-page__empty">
        <p>{{ ko.scroll.noPages }}</p>
      </div>
      <div v-else class="scroll-main-page__timeline">
        <RouterLink to="/scroll/chapters" class="scroll-main-page__chapters-link">
          {{ ko.scroll.chapters }}
        </RouterLink>
        <!-- Recent pages — time ascending (top=oldest, bottom=newest) -->
        <div
          v-for="chapter in allChapters"
          :key="chapter.id"
          class="scroll-main-page__chapter"
        >
          <h2 class="scroll-main-page__chapter-title">{{ chapter.title }}</h2>
          <RouterLink
            v-for="page in chapter.pages"
            :key="page.id"
            :to="`/scroll/${chapter.id}/${page.id}`"
            class="scroll-main-page__page-link"
          >
            <time class="scroll-main-page__page-date" :datetime="page.createdAt">
              {{ formatDate(page.createdAt) }}
            </time>
            <p class="scroll-main-page__page-excerpt">{{ excerpt(page.content) }}</p>
          </RouterLink>
        </div>
      </div>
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

interface ScrollPage {
  id: string;
  content: string;
  createdAt: string;
}

interface ScrollChapter {
  id: string;
  title: string;
  pages: ScrollPage[];
}

const allChapters = computed<ScrollChapter[]>(() => {
  const s = scroll.value as { chapters?: ScrollChapter[] } | null;
  return s?.chapters ?? [];
});

onMounted(() => loadScroll());

function formatDate(dateStr: string) {
  try {
    return new Date(dateStr).toLocaleDateString("ko-KR", { month: "long", day: "numeric" });
  } catch {
    return dateStr;
  }
}

function excerpt(content: string) {
  return content.length > 60 ? `${content.slice(0, 60)}…` : content;
}
</script>

<style scoped>
.scroll-main-page__back {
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

.scroll-main-page__back:hover {
  color: var(--color-accent-gold);
}

.scroll-main-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--color-bg-base);
}

.scroll-main-page__main {
  flex: 1;
  padding: var(--spacing-4) var(--spacing-6);
}

.scroll-main-page__loading {
  display: flex;
  justify-content: center;
  padding: var(--spacing-12);
}

.scroll-main-page__empty {
  text-align: center;
  padding: var(--spacing-16);
}

.scroll-main-page__empty p {
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.scroll-main-page__timeline {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-8);
}

.scroll-main-page__chapters-link {
  font-family: var(--font-family-display);
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  text-decoration: none;
  align-self: flex-end;
}

.scroll-main-page__chapter {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-3);
}

.scroll-main-page__chapter-title {
  font-family: var(--font-family-display);
  font-size: var(--font-size-xs);
  color: var(--color-accent-gold);
  letter-spacing: 0.1em;
  margin: 0;
  text-transform: uppercase;
}

.scroll-main-page__page-link {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-1);
  padding: var(--spacing-4);
  background: var(--color-bg-surface);
  border: 1px solid rgba(232, 199, 126, 0.08);
  border-radius: var(--radius-base);
  text-decoration: none;
  transition: border-color var(--transition-base);
}

.scroll-main-page__page-link:hover {
  border-color: rgba(232, 199, 126, 0.2);
}

.scroll-main-page__page-date {
  font-family: var(--font-family-display);
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.scroll-main-page__page-excerpt {
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: var(--line-height-base);
  margin: 0;
}
</style>
