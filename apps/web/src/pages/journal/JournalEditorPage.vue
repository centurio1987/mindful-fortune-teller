<template>
  <!-- P019: Journal editor (S-JM-3, S-JM-4, S-JM-5) -->
  <!-- ADR: AI침묵 — no AI recommendations in editor (S-JM-3) -->
  <div class="journal-editor-page">
    <AppHeader :title="ko.journal.write" back-to="/journal" />
    <main class="journal-editor-page__main">
      <DynamicPrompt v-if="dynamicPrompt" :prompt="dynamicPrompt" />
      <EmotionPalette v-model="selectedEmotion" class="journal-editor-page__emotion" />
      <textarea
        v-model="content"
        class="journal-editor-page__textarea"
        :placeholder="seedText || ko.journal.editorPlaceholder"
        rows="12"
        @input="scheduleAutoSave"
      />
    </main>
    <footer class="journal-editor-page__footer">
      <button
        type="button"
        class="journal-editor-page__save"
        :disabled="!content.trim() || isSaving"
        @click="save"
      >
        <LoadingSpinner v-if="isSaving" size="sm" />
        <span v-else>{{ ko.journal.save }}</span>
      </button>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useJournal } from "../../composables/useJournal";

const router = useRouter();
const route = useRoute();
const { createJournal, updateJournal, getJournalPrompt } = useJournal();

// S-JM-5: seed text from conversation copy
const seedText = Array.isArray(route.query.seed)
  ? (route.query.seed[0] ?? "")
  : (route.query.seed ?? "");

const content = ref(typeof seedText === "string" ? seedText : "");
const selectedEmotion = ref<string | null>(null);
const dynamicPrompt = ref<string | null>(null);
const isSaving = ref(false);
let savedJournalId: string | null = null;
let autoSaveTimer: ReturnType<typeof setTimeout> | null = null;

onMounted(async () => {
  dynamicPrompt.value = await getJournalPrompt();
});

onUnmounted(() => {
  if (autoSaveTimer) clearTimeout(autoSaveTimer);
});

/** Auto-save with debounce (S-JM-3: automatic save) */
function scheduleAutoSave() {
  if (autoSaveTimer) clearTimeout(autoSaveTimer);
  autoSaveTimer = setTimeout(async () => {
    if (!content.value.trim()) return;
    if (savedJournalId) {
      await updateJournal(savedJournalId, {
        content: content.value,
        emotionTag: selectedEmotion.value,
      });
    }
  }, 2000);
}

async function save() {
  if (!content.value.trim()) return;
  isSaving.value = true;
  try {
    const toolType = typeof route.query.tool === "string" ? route.query.tool : undefined;
    const id = await createJournal({
      content: content.value,
      emotionTag: selectedEmotion.value,
      toolType,
    });
    if (id) {
      savedJournalId = id;
      // S-JM-3 출구: 저장 후 저널 목록(P018)으로 이탈
      await router.push("/journal");
    }
  } finally {
    isSaving.value = false;
  }
}
</script>

<style scoped>
.journal-editor-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--color-bg-base);
}

.journal-editor-page__main {
  flex: 1;
  padding: var(--spacing-4) var(--spacing-6);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-4);
}

.journal-editor-page__emotion {
  flex-shrink: 0;
}

.journal-editor-page__textarea {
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

.journal-editor-page__textarea::placeholder {
  color: var(--color-text-muted);
}

.journal-editor-page__footer {
  padding: var(--spacing-4) var(--spacing-6);
  border-top: 1px solid rgba(232, 199, 126, 0.1);
}

.journal-editor-page__save {
  width: 100%;
  padding: var(--spacing-3);
  background: var(--color-accent-gold);
  color: var(--color-bg-base);
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  border: none;
  border-radius: var(--radius-full);
  cursor: pointer;
}

.journal-editor-page__save:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
</style>
