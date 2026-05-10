// stores/mirror.ts — mirror 5-area tags state
import { defineStore } from "pinia";
import { ref } from "vue";

export interface MirrorTag {
  id: string;
  area: "important_people" | "life_scene" | "compass" | "nowadays";
  content: string;
  isActive: boolean;
  userConfirmed: boolean;
}

export interface Mirror {
  id: string;
  nickname: string | null;
  selfIntroduction: string | null;
  clarityScore: number;
  tags: MirrorTag[];
}

export const useMirrorStore = defineStore("mirror", () => {
  const mirror = ref<Mirror | null>(null);

  function setMirror(data: Mirror) {
    // TODO: implement
    mirror.value = data;
  }

  function addTag(tag: MirrorTag) {
    mirror.value?.tags.push(tag);
  }

  return { mirror, setMirror, addTag };
});
