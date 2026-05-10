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

  function setPartner(partner: AIPartner) {
    // TODO: implement
    selectedPartner.value = partner;
  }

  function updateIntimacy(score: number) {
    // TODO: implement
    intimacyScore.value = score;
  }

  return { selectedPartner, intimacyScore, setPartner, updateIntimacy };
});
