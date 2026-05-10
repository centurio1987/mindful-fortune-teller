// stores/scroll.ts — scroll of destiny chapters and pages state
import { defineStore } from "pinia";
import { ref } from "vue";

export interface ScrollPage {
  id: string;
  content: string;
  branchingSection: string;
  userReaction: "accept" | "want_change" | "silent" | null;
  createdAt: string;
  readAt: string | null;
}

export interface ScrollChapter {
  id: string;
  title: string;
  theme: string;
  chapterType: "prologue" | "main" | "sub";
  pages: ScrollPage[];
}

export interface Scroll {
  id: string;
  hasPrologueChapter: boolean;
  chapters: ScrollChapter[];
}

export const useScrollStore = defineStore("scroll", () => {
  const scroll = ref<Scroll | null>(null);
  const activeChapter = ref<ScrollChapter | null>(null);

  function setScroll(data: Scroll) {
    // TODO: implement
    scroll.value = data;
  }

  function setActiveChapter(chapter: ScrollChapter) {
    activeChapter.value = chapter;
  }

  return { scroll, activeChapter, setScroll, setActiveChapter };
});
