// composables/useCurrentPartner.ts — selected AI partner and intimacy
import { computed, ref } from "vue";
import { useAuthStore } from "../stores/auth";
import { usePartnerStore } from "../stores/partner";

export function useCurrentPartner() {
  const partnerStore = usePartnerStore();
  const authStore = useAuthStore();

  const partner = computed(() => partnerStore.selectedPartner);
  const intimacyScore = computed(() => partnerStore.intimacyScore);
  const isLoading = ref(false);
  const error = ref<string | null>(null);

  async function loadPartner(): Promise<void> {
    if (!authStore.accessToken) return;
    isLoading.value = true;
    error.value = null;
    try {
      const { apiFetch } = await import("../api/client");
      const data = await apiFetch<{
        partner: {
          id: string;
          name: string;
          nameEn: string;
          description: string;
          illustrationUrl: string;
          personalityTone: string;
        };
        relation: { intimacyScore: number; speechTone?: "formal" | "casual" };
      }>("/partners/me", { token: authStore.accessToken });
      if (data.partner) partnerStore.setPartner(data.partner);
      if (data.relation) {
        partnerStore.updateIntimacy(data.relation.intimacyScore);
        if (data.relation.speechTone) partnerStore.setSpeechTone(data.relation.speechTone);
      }
    } catch (e) {
      error.value = e instanceof Error ? e.message : "파트너 정보를 불러오지 못했어요";
    } finally {
      isLoading.value = false;
    }
  }

  return {
    partner,
    intimacyScore,
    isLoading,
    error,
    loadPartner,
  };
}
