import type { JournalToolType } from "@shared/types/journal";
// composables/useJournal.ts — journal list, editor, and tree
import { computed, ref } from "vue";
import * as journalApi from "../api/journal.api";
import { useAuthStore } from "../stores/auth";
import { useJournalStore } from "../stores/journal";

export function useJournal() {
  const journalStore = useJournalStore();
  const authStore = useAuthStore();

  const journals = computed(() => journalStore.journals);
  const keywordTree = computed(() => journalStore.keywordTree);
  const isLoading = ref(false);
  const error = ref<string | null>(null);

  async function loadJournals(): Promise<void> {
    if (!authStore.accessToken) return;
    isLoading.value = true;
    error.value = null;
    try {
      const data = await journalApi.getJournals(authStore.accessToken);
      journalStore.setJournals(data.journals);
    } catch (e) {
      error.value = e instanceof Error ? e.message : "기록을 불러오지 못했어요";
    } finally {
      isLoading.value = false;
    }
  }

  async function createJournal(data: {
    content: string;
    emotionTag?: string | null;
    toolType?: JournalToolType;
  }): Promise<string | null> {
    if (!authStore.accessToken) return null;
    isLoading.value = true;
    error.value = null;
    try {
      const journal = await journalApi.createJournal(authStore.accessToken, data);
      journalStore.addJournal(journal);
      return journal.id;
    } catch (e) {
      error.value = e instanceof Error ? e.message : "기록을 저장하지 못했어요";
      return null;
    } finally {
      isLoading.value = false;
    }
  }

  async function updateJournal(
    id: string,
    data: { content?: string; emotionTag?: string | null }
  ): Promise<void> {
    if (!authStore.accessToken) return;
    try {
      await journalApi.updateJournal(authStore.accessToken, id, data);
    } catch {
      // Best-effort auto-save
    }
  }

  async function getJournalPrompt(): Promise<string | null> {
    if (!authStore.accessToken) return null;
    try {
      const data = await journalApi.getJournalPrompt(authStore.accessToken);
      return data.prompt;
    } catch {
      return null;
    }
  }

  return {
    journals,
    keywordTree,
    isLoading,
    error,
    loadJournals,
    createJournal,
    updateJournal,
    getJournalPrompt,
  };
}
