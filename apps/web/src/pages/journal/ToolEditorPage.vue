<template>
  <!-- P022: AI tool editor (S-JM-6) — letter, self-compassion, value clarification -->
  <!-- External appearance is same as P019 (JournalEditorPage), with tool-specific dynamic prompt -->
  <div class="tool-editor-page">
    <AppHeader :title="toolTitle" back-to="/journal" />
    <main class="tool-editor-page__main">
      <DynamicPrompt v-if="dynamicPrompt" :prompt="dynamicPrompt" />
      <EmotionPalette v-model="selectedEmotion" class="tool-editor-page__emotion" />
      <textarea
        v-model="content"
        class="tool-editor-page__textarea"
        :placeholder="ko.journal.editorPlaceholder"
        rows="14"
      />
    </main>
    <footer class="tool-editor-page__footer">
      <button
        type="button"
        class="tool-editor-page__save"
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
import { computed, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useJournal } from "../../composables/useJournal";
import ko from "../../copy/ko";

const router = useRouter();
const route = useRoute();
const { createJournal, getJournalPrompt } = useJournal();

// Route param: /journal/tool/:toolType
type ToolType = "letter" | "self_compassion" | "value_clarification";
const toolType = (route.params.toolType as ToolType) ?? "letter";

const toolTitle = computed(() => ko.journal.toolTypes[toolType] ?? ko.journal.write);

const content = ref("");
const selectedEmotion = ref<string | null>(null);
const dynamicPrompt = ref<string | null>(null);
const isSaving = ref(false);

onMounted(async () => {
  dynamicPrompt.value = await getJournalPrompt();
});

async function save() {
  if (!content.value.trim()) return;
  isSaving.value = true;
  try {
    // S-JM-6: result stored as journal with toolType
    const id = await createJournal({
      content: content.value,
      emotionTag: selectedEmotion.value,
      toolType,
    });
    if (id) await router.push(`/journal/${id}`);
  } finally {
    isSaving.value = false;
  }
}
</script>

<style scoped>
.tool-editor-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--color-bg-base);
}

.tool-editor-page__main {
  flex: 1;
  padding: var(--spacing-4) var(--spacing-6);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-4);
}

.tool-editor-page__emotion {
  flex-shrink: 0;
}

.tool-editor-page__textarea {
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

.tool-editor-page__textarea::placeholder {
  color: var(--color-text-muted);
}

.tool-editor-page__footer {
  padding: var(--spacing-4) var(--spacing-6);
  border-top: 1px solid rgba(232, 199, 126, 0.1);
}

.tool-editor-page__save {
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

.tool-editor-page__save:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
</style>
