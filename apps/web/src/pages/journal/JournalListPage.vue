<template>
  <!-- P018: Journal list (S-JM-3, S-JM-9) -->
  <div class="journal-list-page">
    <AppHeader :title="ko.journal.list" />
    <main class="journal-list-page__main">
      <div class="journal-list-page__toolbar">
        <RouterLink to="/journal/tree" class="journal-list-page__tree-link">
          卷 {{ ko.journal.tree }}
        </RouterLink>
        <RouterLink to="/journal/editor" class="journal-list-page__write-btn">
          {{ ko.journal.write }}
        </RouterLink>
      </div>
      <div v-if="isLoading" class="journal-list-page__loading">
        <LoadingSpinner size="md" />
      </div>
      <div v-else-if="journals.length === 0" class="journal-list-page__empty">
        <p>{{ ko.journal.empty }}</p>
      </div>
      <ul v-else class="journal-list-page__list">
        <li v-for="journal in journals" :key="journal.id">
          <JournalEntryCard
            :journal-id="journal.id"
            :created-at="journal.createdAt"
            :excerpt="journal.content"
            :emotion-tag="(journal as { emotionTag?: string }).emotionTag as 'happy' | 'sad' | 'angry' | 'fearful' | 'calm' | 'lethargic' | 'love' | undefined"
            @click="openJournal(journal.id)"
          />
        </li>
      </ul>
    </main>
    <BottomNav />
  </div>
</template>

<script setup lang="ts">
import { onMounted } from "vue";
import { useRouter } from "vue-router";
import { useJournal } from "../../composables/useJournal";

const router = useRouter();
const { journals, isLoading, loadJournals } = useJournal();

onMounted(() => loadJournals());

function openJournal(id: string) {
  void router.push(`/journal/${id}`);
}
</script>

<style scoped>
.journal-list-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--color-bg-base);
  padding-bottom: 5rem;
}

.journal-list-page__main {
  flex: 1;
  padding: var(--spacing-4) var(--spacing-6);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-4);
}

.journal-list-page__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.journal-list-page__tree-link {
  font-family: var(--font-family-display);
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  text-decoration: none;
}

.journal-list-page__write-btn {
  padding: var(--spacing-2) var(--spacing-5);
  background: transparent;
  border: 1px solid rgba(232, 199, 126, 0.3);
  border-radius: var(--radius-full);
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  color: var(--color-accent-gold);
  text-decoration: none;
}

.journal-list-page__loading {
  display: flex;
  justify-content: center;
  padding: var(--spacing-12);
}

.journal-list-page__empty {
  text-align: center;
  padding: var(--spacing-12);
}

.journal-list-page__empty p {
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.journal-list-page__list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-3);
}
</style>
