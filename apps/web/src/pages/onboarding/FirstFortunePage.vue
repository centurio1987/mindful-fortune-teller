<template>
  <!-- P007: First fortune reveal (S-FC.5) -->
  <div class="first-fortune-page">
    <header class="first-fortune-page__header">
      <p class="first-fortune-page__title">{{ ko.onboarding.firstFortuneTitle }}</p>
    </header>
    <div class="first-fortune-page__card">
      <LoadingSpinner v-if="isLoading" size="lg" />
      <FortuneCard
        v-else
        :card-name="fortune?.cardName ?? ''"
        :headline-text="fortune?.headlineText ?? ''"
        :revealed="true"
      />
    </div>
    <button type="button" class="first-fortune-page__cta" :disabled="isLoading" @click="proceed">
      {{ ko.common.confirm }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import * as fortuneApi from "../../api/fortune.api";
import { useAuthStore } from "../../stores/auth";

const router = useRouter();
const authStore = useAuthStore();

interface Fortune {
  cardName?: string;
  headlineText?: string;
}

const fortune = ref<Fortune | null>(null);
const isLoading = ref(true);

onMounted(async () => {
  if (!authStore.accessToken) return;
  try {
    const data = await fortuneApi.getTodayFortune(authStore.accessToken);
    fortune.value = { headlineText: data.headlineText };
  } catch {
    // Show empty card
  } finally {
    isLoading.value = false;
  }
});

async function proceed() {
  await router.push("/onboarding/scroll-intro");
}
</script>

<style scoped>
.first-fortune-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: var(--spacing-8) var(--spacing-6);
  background: var(--color-bg-base);
  gap: var(--spacing-8);
}

.first-fortune-page__header {
  text-align: center;
}

.first-fortune-page__title {
  font-family: var(--font-family-display);
  font-size: var(--font-size-lg);
  color: var(--color-text-secondary);
  margin: 0;
}

.first-fortune-page__card {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
}

.first-fortune-page__cta {
  width: 100%;
  padding: var(--spacing-4);
  background: var(--color-accent-gold);
  color: var(--color-bg-base);
  font-family: var(--font-family-display);
  font-size: var(--font-size-base);
  border: none;
  border-radius: var(--radius-full);
  cursor: pointer;
}

.first-fortune-page__cta:disabled {
  opacity: 0.4;
}
</style>
