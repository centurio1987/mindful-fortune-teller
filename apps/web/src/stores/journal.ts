import type { Journal } from "@wrtn/shared";
// stores/journal.ts — journal list and keyword tree state
import { defineStore } from "pinia";
import { ref } from "vue";

export interface JournalTreeNode {
  id: string;
  keyword: string;
  frequency: number;
  recencyWeight: number;
}

export const useJournalStore = defineStore("journal", () => {
  const journals = ref<Journal[]>([]);
  const keywordTree = ref<JournalTreeNode[]>([]);

  function setJournals(list: Journal[]) {
    // TODO: implement
    journals.value = list;
  }

  function addJournal(journal: Journal) {
    journals.value.unshift(journal);
  }

  function setKeywordTree(nodes: JournalTreeNode[]) {
    keywordTree.value = nodes;
  }

  return { journals, keywordTree, setJournals, addJournal, setKeywordTree };
});
