<template>
  <!-- P021: Keyword tree (S-JM-9) — visual keyword node exploration -->
  <div class="journal-tree-page">
    <AppHeader :title="ko.journal.tree" back-to="/journal" />
    <main class="journal-tree-page__main">
      <div v-if="isLoading" class="journal-tree-page__loading">
        <LoadingSpinner size="md" />
      </div>
      <div v-else-if="keywordTree.length === 0" class="journal-tree-page__empty">
        <p>{{ ko.journal.empty }}</p>
      </div>
      <div v-else class="journal-tree-page__nodes">
        <button
          v-for="node in keywordTree"
          :key="node.id"
          type="button"
          class="journal-tree-page__node"
          :style="nodeStyle(node)"
          @click="selectNode(node.id)"
        >
          {{ node.keyword }}
        </button>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from "vue";
import { useRouter } from "vue-router";
import { useJournal } from "../../composables/useJournal";
import type { JournalTreeNode } from "../../stores/journal";

const router = useRouter();
const { keywordTree, isLoading, loadJournals } = useJournal();

onMounted(() => loadJournals());

/** Node size based on frequency and recency weight (S-JM-9: frequency/recency weighted) */
function nodeStyle(node: JournalTreeNode) {
  const size = 0.8 + node.frequency * 0.1 + node.recencyWeight * 0.05;
  return {
    fontSize: `${Math.min(size, 1.6)}rem`,
    opacity: 0.5 + node.recencyWeight * 0.5,
  };
}

function selectNode(nodeId: string) {
  void router.push({ path: "/journal", query: { keyword: nodeId } });
}
</script>

<style scoped>
.journal-tree-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--color-bg-base);
}

.journal-tree-page__main {
  flex: 1;
  padding: var(--spacing-6);
}

.journal-tree-page__loading,
.journal-tree-page__empty {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: var(--spacing-16);
}

.journal-tree-page__empty p {
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.journal-tree-page__nodes {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-4);
  align-items: center;
  justify-content: center;
  padding: var(--spacing-8) 0;
}

.journal-tree-page__node {
  background: none;
  border: none;
  font-family: var(--font-family-display);
  color: var(--color-text-primary);
  cursor: pointer;
  padding: var(--spacing-2) var(--spacing-3);
  transition: color var(--transition-fast);
}

.journal-tree-page__node:hover {
  color: var(--color-accent-gold);
}
</style>
