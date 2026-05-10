<template>
  <!-- P001: Splash screen — first entry, routes to onboarding or home -->
  <div class="splash-page">
    <div class="splash-page__content">
      <h1 class="splash-page__title">★</h1>
      <p class="splash-page__subtitle">{{ ko.onboarding.welcome }}</p>
      <LoadingSpinner size="lg" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from "vue";
import { useRouter } from "vue-router";
import { useAuth } from "../../composables/useAuth";

const router = useRouter();
const { isLoggedIn, refreshAccessToken } = useAuth();

onMounted(async () => {
  // Brief delay for splash effect (design-concept §5: intentional 0.6-1.2s delay)
  await new Promise((r) => setTimeout(r, 800));

  // 저장된 refresh token으로 세션 복원 시도
  if (!isLoggedIn.value) {
    await refreshAccessToken();
  }

  if (isLoggedIn.value) {
    await router.push("/today");
  } else {
    // S-FC.1: new users go to register/login page first
    await router.push("/onboarding/register");
  }
});
</script>

<style scoped>
.splash-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--color-bg-base);
}

.splash-page__content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--spacing-8);
  text-align: center;
}

.splash-page__title {
  font-size: 4rem;
  color: var(--color-accent-gold);
  margin: 0;
  animation: card-breathe 2.5s ease-in-out infinite;
}

.splash-page__subtitle {
  font-family: var(--font-family-display);
  font-size: var(--font-size-base);
  color: var(--color-text-secondary);
  margin: 0;
  line-height: var(--line-height-loose);
}

@keyframes card-breathe {
  0%,
  100% {
    opacity: 0.6;
  }
  50% {
    opacity: 1;
  }
}
</style>
