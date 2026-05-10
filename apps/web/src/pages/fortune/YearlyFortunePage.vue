<template>
  <!-- P014: Yearly fortune (S-DF-3) -->
  <div class="yearly-fortune-page">
    <div v-if="isLoading" class="yearly-fortune-page__loading">
      <LoadingSpinner size="lg" />
      <p class="yearly-fortune-page__loading-msg">{{ ko.fortune.generating }}</p>
    </div>
    <template v-else-if="fortune">
      <div class="yearly-fortune-page__header">
        <p class="yearly-fortune-page__period">{{ fortune.period }}년</p>
        <p class="yearly-fortune-page__headline">{{ fortune.headlineText }}</p>
      </div>
      <div class="yearly-fortune-page__content">
        <p class="yearly-fortune-page__text">{{ fortune.fullContent }}</p>
      </div>
      <div v-if="fortune.actionFrame" class="yearly-fortune-page__action-frame">
        <div class="yearly-fortune-page__action-item">
          <span class="yearly-fortune-page__action-label">{{ ko.fortune.actionCareful }}</span>
          <span class="yearly-fortune-page__action-text">{{ fortune.actionFrame.careful }}</span>
        </div>
        <div class="yearly-fortune-page__action-item">
          <span class="yearly-fortune-page__action-label">{{ ko.fortune.actionFocus }}</span>
          <span class="yearly-fortune-page__action-text">{{ fortune.actionFrame.focus }}</span>
        </div>
        <div class="yearly-fortune-page__action-item">
          <span class="yearly-fortune-page__action-label">{{ ko.fortune.actionPrevent }}</span>
          <span class="yearly-fortune-page__action-text">{{ fortune.actionFrame.prevent }}</span>
        </div>
      </div>
    </template>
    <div v-else class="yearly-fortune-page__empty">
      <p>{{ ko.fortune.notReady }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import type { PeriodFortune } from "../../api/fortune.api";
import * as fortuneApi from "../../api/fortune.api";
import { ko } from "../../copy/ko";
import { useAuthStore } from "../../stores/auth";

const authStore = useAuthStore();
const isLoading = ref(true);
const fortune = ref<PeriodFortune | null>(null);

onMounted(async () => {
  if (!authStore.accessToken) return;
  try {
    fortune.value = await fortuneApi.getYearlyFortune(authStore.accessToken);
  } catch {
    fortune.value = null;
  } finally {
    isLoading.value = false;
  }
});
</script>

<style scoped>
.yearly-fortune-page {
  padding: var(--spacing-6);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-6);
}

.yearly-fortune-page__loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--spacing-4);
  padding: var(--spacing-16);
}

.yearly-fortune-page__loading-msg {
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  margin: 0;
}

.yearly-fortune-page__header {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-2);
}

.yearly-fortune-page__period {
  font-family: var(--font-family-display);
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  letter-spacing: 0.08em;
  margin: 0;
}

.yearly-fortune-page__headline {
  font-family: var(--font-family-display);
  font-size: var(--font-size-lg);
  color: var(--color-accent-gold);
  margin: 0;
}

.yearly-fortune-page__content {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-4);
}

.yearly-fortune-page__text {
  font-family: var(--font-family-display);
  font-size: var(--font-size-base);
  color: var(--color-text-primary);
  line-height: var(--line-height-loose);
  margin: 0;
}

.yearly-fortune-page__action-frame {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-3);
  border-left: 2px solid rgba(232, 199, 126, 0.3);
  padding-left: var(--spacing-4);
}

.yearly-fortune-page__action-item {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-1);
}

.yearly-fortune-page__action-label {
  font-family: var(--font-family-display);
  font-size: var(--font-size-xs);
  color: var(--color-accent-gold);
  letter-spacing: 0.08em;
}

.yearly-fortune-page__action-text {
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.yearly-fortune-page__empty {
  text-align: center;
  padding: var(--spacing-16);
}

.yearly-fortune-page__empty p {
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}
</style>
