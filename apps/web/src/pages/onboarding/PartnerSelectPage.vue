<template>
  <!-- P002: Partner selection — carousel swipe (S-FC.1) -->
  <div class="partner-select-page">
    <header class="partner-select-page__header">
      <p class="partner-select-page__hint">{{ ko.onboarding.selectPartnerHint }}</p>
    </header>

    <div class="partner-select-page__carousel-wrap">
      <div
        class="partner-select-page__carousel"
        ref="carouselEl"
        @scroll.passive="onScroll"
      >
        <div
          v-for="(partner, idx) in partners"
          :key="partner.id"
          class="partner-card"
          :class="{ 'partner-card--active': selectedId === partner.id }"
          @click="scrollToIndex(idx)"
        >
          <div class="partner-card__img-wrap">
            <PartnerAvatarBackground
              :partner-id="partner.nameEn.toLowerCase()"
              :partner-name="partner.name"
            />
          </div>
          <div class="partner-card__info">
            <h2 class="partner-card__name">{{ partner.name }}</h2>
            <p class="partner-card__desc">{{ partner.description }}</p>
          </div>
        </div>
      </div>
    </div>

    <div class="partner-select-page__dots" aria-hidden="true">
      <span
        v-for="partner in partners"
        :key="partner.id"
        class="partner-select-page__dot"
        :class="{ 'partner-select-page__dot--active': selectedId === partner.id }"
      />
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
import { ApiError, apiFetch } from "../../api/client";
import { useAuthStore } from "../../stores/auth";
import { usePartnerStore } from "../../stores/partner";

// Matches CSS: card width 160px + gap 20px
const CARD_STEP_PX = 180;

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
const carouselEl = ref<HTMLElement | null>(null);

onMounted(async () => {
  try {
    const data = await apiFetch<{ partners: Partner[] }>("/partners", {
      token: authStore.accessToken ?? undefined,
    });
    partners.value = data.partners;
    if (data.partners.length > 0) {
      selectedId.value = data.partners[0].id;
    }
  } catch {
    // Non-critical — user still sees empty state
  }
});

function onScroll() {
  if (!carouselEl.value || partners.value.length === 0) return;
  const idx = Math.round(carouselEl.value.scrollLeft / CARD_STEP_PX);
  const partner = partners.value[Math.min(idx, partners.value.length - 1)];
  if (partner) selectedId.value = partner.id;
}

function scrollToIndex(idx: number) {
  carouselEl.value?.scrollTo({ left: idx * CARD_STEP_PX, behavior: "smooth" });
}

async function confirm() {
  if (!selectedId.value || !authStore.accessToken) return;
  isLoading.value = true;
  try {
    await apiFetch("/partners/select", {
      method: "PUT",
      body: JSON.stringify({ partnerId: selectedId.value, speechTonePreference: "formal" }),
      token: authStore.accessToken,
    });
    const partner = partners.value.find((p) => p.id === selectedId.value);
    if (partner) partnerStore.setPartner(partner);
    await router.push("/onboarding/intimacy");
  } catch (err) {
    // Partner already selected in a prior session — treat as success and advance
    if (err instanceof ApiError && err.code === "PARTNER_ALREADY_SELECTED") {
      const partner = partners.value.find((p) => p.id === selectedId.value);
      if (partner) partnerStore.setPartner(partner);
      await router.push("/onboarding/intimacy");
      return;
    }
    // Other errors: stay on page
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
  padding: var(--spacing-8) 0;
  background: var(--color-bg-base);
  gap: var(--spacing-6);
}

.partner-select-page__header {
  text-align: center;
  padding: 0 var(--spacing-6);
}

.partner-select-page__hint {
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  margin: 0;
}

/* Clip overflow so side-cards don't widen the page */
.partner-select-page__carousel-wrap {
  overflow: hidden;
  flex: 1;
  display: flex;
  align-items: center;
}

.partner-select-page__carousel {
  display: flex;
  /* gap matches CARD_STEP_PX: 160px card + 20px gap = 180px */
  gap: var(--spacing-5);
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  /* center the first card: half-container minus half-card (80px) */
  padding-inline: calc(50% - 5rem);
  scroll-padding-inline: calc(50% - 5rem);
  scrollbar-width: none;
  -ms-overflow-style: none;
  width: 100%;
  align-items: center;
}

.partner-select-page__carousel::-webkit-scrollbar {
  display: none;
}

/* Tarot card proportions: 160×280px ≈ 4:7 */
.partner-card {
  flex-shrink: 0;
  width: 10rem;    /* 160px */
  height: 17.5rem; /* 280px */
  scroll-snap-align: center;
  display: flex;
  flex-direction: column;
  background: var(--color-bg-surface);
  border: 1px solid rgba(232, 199, 126, 0.1);
  border-radius: var(--radius-lg);
  cursor: pointer;
  overflow: hidden;
  transition:
    border-color var(--transition-base),
    transform var(--transition-base),
    opacity var(--transition-base),
    box-shadow var(--transition-base);
  transform: scale(0.9);
  opacity: 0.55;
}

.partner-card--active {
  border-color: var(--color-accent-gold);
  box-shadow: var(--shadow-glow-gold);
  transform: scale(1);
  opacity: 1;
}

/* Image area takes remaining height above info section */
.partner-card__img-wrap {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* Make PartnerAvatarBackground fill the image wrap */
.partner-card__img-wrap :deep(.partner-avatar-bg) {
  width: 100%;
  height: 100%;
  justify-content: center;
}

.partner-card__info {
  flex-shrink: 0;
  padding: var(--spacing-3) var(--spacing-3) var(--spacing-4);
  text-align: center;
}

.partner-card__name {
  font-family: var(--font-family-display);
  font-size: var(--font-size-base);
  color: var(--color-text-primary);
  margin: 0 0 var(--spacing-1);
}

.partner-card__desc {
  font-family: var(--font-family-display);
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  margin: 0;
  line-height: var(--line-height-base);
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* Dot indicators */
.partner-select-page__dots {
  display: flex;
  justify-content: center;
  gap: var(--spacing-2);
}

.partner-select-page__dot {
  width: 6px;
  height: 6px;
  border-radius: var(--radius-full);
  background: rgba(232, 199, 126, 0.2);
  transition: background var(--transition-base);
}

.partner-select-page__dot--active {
  background: var(--color-accent-gold);
  width: 16px;
  transition: width var(--transition-base), background var(--transition-base);
}

.partner-select-page__footer {
  padding: 0 var(--spacing-6);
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
