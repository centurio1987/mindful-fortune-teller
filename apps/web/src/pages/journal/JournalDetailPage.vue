<template>
  <!-- P020: Journal detail — view and edit (S-JM-3) -->
  <!-- ADR: AI침묵 — no AI summaries or related widgets -->
  <div class="journal-detail-page">
    <AppHeader back-to="/journal" />
    <div v-if="isLoading" class="journal-detail-page__loading">
      <LoadingSpinner size="md" />
    </div>
    <main v-else-if="journal" class="journal-detail-page__main">
      <div class="journal-detail-page__header">
        <time class="journal-detail-page__date" :datetime="journal.createdAt">
          {{ formattedDate }}
        </time>
        <EmotionPalette
          :model-value="(journal as { emotionTag?: string }).emotionTag ?? null"
          @update:model-value="updateEmotion"
        />
      </div>
      <textarea
        v-model="editableContent"
        class="journal-detail-page__content"
        rows="20"
        @input="scheduleAutoSave"
      />
    </main>
    <div v-else class="journal-detail-page__error">
      <p>{{ ko.common.error }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from "vue";
import { useRoute } from "vue-router";
import * as journalApi from "../../api/journal.api";
import { useAuthStore } from "../../stores/auth";

const route = useRoute();
const authStore = useAuthStore();

const journalId = route.params.id as string;
const journal = ref<{ id: string; createdAt: string; content: string; emotionTag?: string } | null>(
  null
);
const editableContent = ref("");
const isLoading = ref(true);
let autoSaveTimer: ReturnType<typeof setTimeout> | null = null;

onMounted(async () => {
  if (!authStore.accessToken) return;
  try {
    const data = await journalApi.getJournal(authStore.accessToken, journalId);
    journal.value = data as typeof journal.value;
    editableContent.value = data.content;
  } catch {
    journal.value = null;
  } finally {
    isLoading.value = false;
  }
});

onUnmounted(() => {
  if (autoSaveTimer) clearTimeout(autoSaveTimer);
});

const formattedDate = computed(() => {
  if (!journal.value) return "";
  try {
    return new Date(journal.value.createdAt).toLocaleDateString("ko-KR", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  } catch {
    return journal.value.createdAt;
  }
});

function scheduleAutoSave() {
  if (autoSaveTimer) clearTimeout(autoSaveTimer);
  autoSaveTimer = setTimeout(async () => {
    if (!authStore.accessToken || !journal.value) return;
    await journalApi.updateJournal(authStore.accessToken, journalId, {
      content: editableContent.value,
    });
  }, 2000);
}

async function updateEmotion(emotion: string) {
  if (!authStore.accessToken || !journal.value) return;
  journal.value = { ...journal.value, emotionTag: emotion };
  await journalApi.updateJournal(authStore.accessToken, journalId, { emotionTag: emotion });
}
</script>

<style scoped>
.journal-detail-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--color-bg-base);
}

.journal-detail-page__loading {
  display: flex;
  justify-content: center;
  padding: var(--spacing-16);
}

.journal-detail-page__main {
  flex: 1;
  padding: var(--spacing-4) var(--spacing-6);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-6);
}

.journal-detail-page__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.journal-detail-page__date {
  font-family: var(--font-family-display);
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  letter-spacing: 0.05em;
}

.journal-detail-page__content {
  flex: 1;
  background: transparent;
  border: none;
  color: var(--color-text-primary);
  font-family: var(--font-family-display);
  font-size: var(--font-size-base);
  line-height: var(--line-height-loose);
  resize: none;
  outline: none;
  width: 100%;
}

.journal-detail-page__error {
  padding: var(--spacing-16) var(--spacing-6);
  text-align: center;
}

.journal-detail-page__error p {
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}
</style>
