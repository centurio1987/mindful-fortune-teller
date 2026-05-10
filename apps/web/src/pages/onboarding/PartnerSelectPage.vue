<template>
  <!-- P002: Partner selection — swipe cards for 5 partners (S-FC.1) -->
  <div class="partner-select-page">
    <header class="partner-select-page__header">
      <p class="partner-select-page__hint">{{ ko.onboarding.selectPartnerHint }}</p>
    </header>
    <div class="partner-select-page__cards">
      <div
        v-for="partner in partners"
        :key="partner.id"
        class="partner-select-page__card"
        :class="{ 'partner-select-page__card--active': selectedId === partner.id }"
        @click="select(partner.id)"
      >
        <PartnerAvatarBackground
          :partner-id="partner.nameEn.toLowerCase()"
          :partner-name="partner.name"
        />
        <div class="partner-select-page__card-info">
          <h2 class="partner-select-page__card-name">{{ partner.name }}</h2>
          <p class="partner-select-page__card-desc">{{ partner.description }}</p>
        </div>
      </div>
    </div>
    <footer class="partner-select-page__footer">
      <button
        type="button"
        class="partner-select-page__cta"
        :disabled="!selectedId || isLoading"
        @click="confirm"
      >
        <LoadingSpinner v-if="isLoading" size="sm" />
        <span v-else>{{ ko.onboarding.choosePartner }}</span>
      </button>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { apiFetch } from "../../api/client";
import { useAuthStore } from "../../stores/auth";
import { usePartnerStore } from "../../stores/partner";

const router = useRouter();
const authStore = useAuthStore();
const partnerStore = usePartnerStore();

interface Partner {
  id: string;
  name: string;
  nameEn: string;
  description: string;
  illustrationUrl: string;
  personalityTone: string;
}

const partners = ref<Partner[]>([]);
const selectedId = ref<string | null>(null);
const isLoading = ref(false);

onMounted(async () => {
  if (!authStore.accessToken) return;
  try {
    const data = await apiFetch<{ partners: Partner[] }>("/partners", {
      token: authStore.accessToken,
    });
    partners.value = data.partners;
  } catch {
    // Non-critical — user still sees empty state
  }
});

function select(id: string) {
  selectedId.value = id;
}

async function confirm() {
  if (!selectedId.value || !authStore.accessToken) return;
  isLoading.value = true;
  try {
    await apiFetch("/partners/select", {
      method: "POST",
      body: JSON.stringify({ partnerId: selectedId.value }),
      token: authStore.accessToken,
    });
    const partner = partners.value.find((p) => p.id === selectedId.value);
    if (partner) partnerStore.setPartner(partner);
    await router.push("/onboarding/intimacy");
  } catch {
    // Stay on page
  } finally {
    isLoading.value = false;
  }
}
</script>

<style scoped>
.partner-select-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  padding: var(--spacing-8) var(--spacing-6);
  background: var(--color-bg-base);
  gap: var(--spacing-8);
}

.partner-select-page__header {
  text-align: center;
}

.partner-select-page__hint {
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  margin: 0;
}

.partner-select-page__cards {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-4);
  flex: 1;
  overflow-y: auto;
}

.partner-select-page__card {
  display: flex;
  align-items: center;
  gap: var(--spacing-4);
  padding: var(--spacing-4);
  background: var(--color-bg-surface);
  border: 1px solid rgba(232, 199, 126, 0.1);
  border-radius: var(--radius-lg);
  cursor: pointer;
  transition: border-color var(--transition-base);
}

.partner-select-page__card--active {
  border-color: var(--color-accent-gold);
  box-shadow: var(--shadow-glow-gold);
}

.partner-select-page__card-info {
  flex: 1;
}

.partner-select-page__card-name {
  font-family: var(--font-family-display);
  font-size: var(--font-size-lg);
  color: var(--color-text-primary);
  margin: 0 0 var(--spacing-1);
}

.partner-select-page__card-desc {
  font-family: var(--font-family-display);
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  margin: 0;
  line-height: var(--line-height-base);
}

.partner-select-page__footer {
  padding-bottom: var(--spacing-8);
}

.partner-select-page__cta {
  width: 100%;
  padding: var(--spacing-4) var(--spacing-6);
  background: var(--color-accent-gold);
  color: var(--color-bg-base);
  font-family: var(--font-family-display);
  font-size: var(--font-size-base);
  border: none;
  border-radius: var(--radius-full);
  cursor: pointer;
  transition: opacity var(--transition-base);
}

.partner-select-page__cta:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
</style>
