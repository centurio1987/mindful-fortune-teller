<template>
  <!-- P008: Scroll of destiny intro chapter (S-SD-1, S-FC.6) — 1회만 생성 -->
  <div class="scroll-intro-page">
    <div v-if="isLoading" class="scroll-intro-page__spinner">
      <LoadingSpinner size="lg" />
    </div>
    <template v-else-if="page">
      <ScrollPageBody :content="page.content" :chapter-title="ko.scroll.prelude" />
      <button type="button" class="scroll-intro-page__cta" @click="proceed">
        {{ ko.onboarding.scrollIntroContinue }}
      </button>
    </template>
    <div v-else class="scroll-intro-page__empty">
      <p>{{ ko.onboarding.scrollIntroLoading }}</p>
      <button type="button" class="scroll-intro-page__cta" @click="proceed">
        {{ ko.common.confirm }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { apiFetch } from "../../api/client";
import { useAuthStore } from "../../stores/auth";

const router = useRouter();
const authStore = useAuthStore();

interface ScrollPage {
  id: string;
  content: string;
}

const page = ref<ScrollPage | null>(null);
const isLoading = ref(true);

onMounted(async () => {
  if (!authStore.accessToken) return;
  try {
    // Try to get existing scroll first
    const existing = await apiFetch<{ chapters: { pages: ScrollPage[] }[] } | null>("/scroll", {
      token: authStore.accessToken,
    });
    const firstPage = existing?.chapters?.[0]?.pages?.[0];
    if (firstPage) {
      page.value = firstPage;
      return;
    }
    // No scroll yet — initialize + generate prologue (S-SD-1)
    const initiated = await apiFetch<{ page: ScrollPage }>("/scroll/init", {
      method: "POST",
      token: authStore.accessToken,
    });
    page.value = initiated.page ?? null;
  } catch {
    // Non-blocking: user can proceed without seeing prologue
  } finally {
    isLoading.value = false;
  }
});

async function proceed() {
  await router.push("/onboarding/guide");
}
</script>

<style scoped>
.scroll-intro-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--color-bg-base);
  padding: var(--spacing-8) 0;
}

.scroll-intro-page__spinner {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}

.scroll-intro-page__cta {
  margin: var(--spacing-8) var(--spacing-6);
  width: calc(100% - var(--spacing-12));
  padding: var(--spacing-4);
  background: var(--color-accent-gold);
  color: var(--color-bg-base);
  font-family: var(--font-family-display);
  font-size: var(--font-size-base);
  border: none;
  border-radius: var(--radius-full);
  cursor: pointer;
}

.scroll-intro-page__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  flex: 1;
  gap: var(--spacing-8);
  padding: var(--spacing-8) var(--spacing-6);
}

.scroll-intro-page__empty p {
  font-family: var(--font-family-display);
  font-size: var(--font-size-base);
  color: var(--color-text-secondary);
  text-align: center;
}
</style>
