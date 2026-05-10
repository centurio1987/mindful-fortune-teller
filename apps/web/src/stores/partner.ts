// stores/partner.ts — selected AI partner and intimacy state
import { defineStore } from "pinia";
import { ref } from "vue";

export interface AIPartner {
  id: string;
  name: string;
  nameEn: string;
  description: string;
  illustrationUrl: string;
  personalityTone: string;
}

export const usePartnerStore = defineStore("partner", () => {
  const selectedPartner = ref<AIPartner | null>(null);
  const intimacyScore = ref<number>(0);
  const speechTone = ref<"formal" | "casual">("formal");

  function setPartner(partner: AIPartner) {
    selectedPartner.value = partner;
  }

  function updateIntimacy(score: number) {
    intimacyScore.value = score;
  }

  function setSpeechTone(tone: "formal" | "casual") {
    speechTone.value = tone;
  }

  return { selectedPartner, intimacyScore, speechTone, setPartner, updateIntimacy, setSpeechTone };
});
