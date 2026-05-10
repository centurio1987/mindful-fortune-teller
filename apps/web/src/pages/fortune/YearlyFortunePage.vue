<template>
  <!-- P014: Yearly fortune (S-DF-3) -->
  <div class="yearly-fortune-page">
    <div v-if="isLoading" class="yearly-fortune-page__loading">
      <LoadingSpinner size="lg" />
    </div>
    <template v-else-if="fortune">
      <div class="yearly-fortune-page__content">
        <p class="yearly-fortune-page__text">{{ fortune.fullContent }}</p>
      </div>
    </template>
    <div v-else class="yearly-fortune-page__empty">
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
    const data = await fortuneApi.getYearlyFortune(authStore.accessToken);
    fortune.value = data.fortune as { fullContent?: string } | null;
  } catch {
    // Show empty state
  } finally {
    isLoading.value = false;
  }
});
</script>

<style scoped>
.yearly-fortune-page {
  padding: var(--spacing-6);
}

.yearly-fortune-page__loading {
  display: flex;
  justify-content: center;
  padding: var(--spacing-16);
}

.yearly-fortune-page__content {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-6);
}

.yearly-fortune-page__text {
  font-family: var(--font-family-display);
  font-size: var(--font-size-base);
  color: var(--color-text-primary);
  line-height: var(--line-height-loose);
  margin: 0;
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
