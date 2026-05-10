<template>
  <!-- P013: Monthly fortune (S-DF-3) -->
  <div class="monthly-fortune-page">
    <div v-if="isLoading" class="monthly-fortune-page__loading">
      <LoadingSpinner size="lg" />
    </div>
    <template v-else-if="fortune">
      <div class="monthly-fortune-page__content">
        <p class="monthly-fortune-page__text">{{ fortune.fullContent }}</p>
      </div>
    </template>
    <div v-else class="monthly-fortune-page__empty">
      <p>{{ ko.fortune.notReady }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import * as fortuneApi from "../../api/fortune.api";
import { useAuthStore } from "../../stores/auth";

const authStore = useAuthStore();
const isLoading = ref(true);
const fortune = ref<{ fullContent?: string } | null>(null);

onMounted(async () => {
  if (!authStore.accessToken) return;
  try {
    const data = await fortuneApi.getMonthlyFortune(authStore.accessToken);
    fortune.value = data.fortune as { fullContent?: string } | null;
  } catch {
    // Show empty state
  } finally {
    isLoading.value = false;
  }
});
</script>

<style scoped>
.monthly-fortune-page {
  padding: var(--spacing-6);
}

.monthly-fortune-page__loading {
  display: flex;
  justify-content: center;
  padding: var(--spacing-16);
}

.monthly-fortune-page__content {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-6);
}

.monthly-fortune-page__text {
  font-family: var(--font-family-display);
  font-size: var(--font-size-base);
  color: var(--color-text-primary);
  line-height: var(--line-height-loose);
  margin: 0;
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
