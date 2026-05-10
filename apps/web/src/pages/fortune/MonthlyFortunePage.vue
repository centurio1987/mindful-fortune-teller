<template>
  <!-- P013: Monthly fortune (S-DF-3) -->
  <div class="monthly-fortune-page">
    <div v-if="isLoading" class="monthly-fortune-page__loading">
      <LoadingSpinner size="lg" />
      <p class="monthly-fortune-page__loading-msg">{{ ko.fortune.generating }}</p>
    </div>
    <template v-else-if="fortune">
      <div class="monthly-fortune-page__header">
        <p class="monthly-fortune-page__period">{{ fortune.period }}</p>
        <p class="monthly-fortune-page__headline">{{ fortune.headlineText }}</p>
      </div>
      <div class="monthly-fortune-page__content">
        <p class="monthly-fortune-page__text">{{ fortune.fullContent }}</p>
      </div>
      <div v-if="fortune.actionFrame" class="monthly-fortune-page__action-frame">
        <div class="monthly-fortune-page__action-item">
          <span class="monthly-fortune-page__action-label">{{ ko.fortune.actionCareful }}</span>
          <span class="monthly-fortune-page__action-text">{{ fortune.actionFrame.careful }}</span>
        </div>
        <div class="monthly-fortune-page__action-item">
          <span class="monthly-fortune-page__action-label">{{ ko.fortune.actionFocus }}</span>
          <span class="monthly-fortune-page__action-text">{{ fortune.actionFrame.focus }}</span>
        </div>
        <div class="monthly-fortune-page__action-item">
          <span class="monthly-fortune-page__action-label">{{ ko.fortune.actionPrevent }}</span>
          <span class="monthly-fortune-page__action-text">{{ fortune.actionFrame.prevent }}</span>
        </div>
      </div>
    </template>
    <div v-else class="monthly-fortune-page__empty">
      <p>{{ ko.fortune.notReady }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import type { PeriodFortune } from "../../api/fortune.api";
import * as fortuneApi from "../../api/fortune.api";
import { useAuthStore } from "../../stores/auth";
import { ko } from "../../copy/ko";

const authStore = useAuthStore();
const isLoading = ref(true);
const fortune = ref<PeriodFortune | null>(null);

onMounted(async () => {
  if (!authStore.accessToken) return;
  try {
    fortune.value = await fortuneApi.getMonthlyFortune(authStore.accessToken);
  } catch {
    fortune.value = null;
  } finally {
    isLoading.value = false;
  }
});
</script>

<style scoped>
.monthly-fortune-page {
  padding: var(--spacing-6);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-6);
}

.monthly-fortune-page__loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--spacing-4);
  padding: var(--spacing-16);
}

.monthly-fortune-page__loading-msg {
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  margin: 0;
}

.monthly-fortune-page__header {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-2);
}

.monthly-fortune-page__period {
  font-family: var(--font-family-display);
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  letter-spacing: 0.08em;
  margin: 0;
}

.monthly-fortune-page__headline {
  font-family: var(--font-family-display);
  font-size: var(--font-size-lg);
  color: var(--color-accent-gold);
  margin: 0;
}

.monthly-fortune-page__content {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-4);
}

.monthly-fortune-page__text {
  font-family: var(--font-family-display);
  font-size: var(--font-size-base);
  color: var(--color-text-primary);
  line-height: var(--line-height-loose);
  margin: 0;
}

.monthly-fortune-page__action-frame {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-3);
  border-left: 2px solid rgba(232, 199, 126, 0.3);
  padding-left: var(--spacing-4);
}

.monthly-fortune-page__action-item {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-1);
}

.monthly-fortune-page__action-label {
  font-family: var(--font-family-display);
  font-size: var(--font-size-xs);
  color: var(--color-accent-gold);
  letter-spacing: 0.08em;
}

.monthly-fortune-page__action-text {
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.monthly-fortune-page__empty {
  text-align: center;
  padding: var(--spacing-16);
}

.monthly-fortune-page__empty p {
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}
</style>
