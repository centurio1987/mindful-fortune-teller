<template>
  <!-- P001-1: Register / login — new user entry point (S-FC.1) -->
  <div class="register-page">
    <header class="register-page__header">
      <h1 class="register-page__title">★</h1>
      <p class="register-page__subtitle">{{ ko.onboarding.welcome }}</p>
    </header>

    <div class="register-page__tabs">
      <button
        type="button"
        class="register-page__tab"
        :class="{ 'register-page__tab--active': mode === 'register' }"
        @click="mode = 'register'"
      >
        {{ ko.onboarding.registerTab }}
      </button>
      <button
        type="button"
        class="register-page__tab"
        :class="{ 'register-page__tab--active': mode === 'login' }"
        @click="mode = 'login'"
      >
        {{ ko.onboarding.loginTab }}
      </button>
    </div>

    <form class="register-page__form" @submit.prevent="submit">
      <fieldset class="register-page__fieldset">
        <label class="register-page__label">{{ ko.onboarding.emailLabel }}</label>
        <input
          v-model="email"
          type="email"
          class="register-page__input"
          autocomplete="email"
          required
        />
      </fieldset>
      <fieldset class="register-page__fieldset">
        <label class="register-page__label">{{ ko.onboarding.passwordLabel }}</label>
        <input
          v-model="password"
          type="password"
          class="register-page__input"
          autocomplete="current-password"
          required
        />
      </fieldset>
      <div v-if="error" class="register-page__error">{{ error }}</div>
      <button
        type="submit"
        class="register-page__cta"
        :disabled="isLoading"
      >
        <LoadingSpinner v-if="isLoading" size="sm" />
        <span v-else>{{ mode === 'register' ? ko.onboarding.registerSubmit : ko.onboarding.loginSubmit }}</span>
      </button>
    </form>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { useRouter } from "vue-router";
import * as authApi from "../../api/auth.api";
import ko from "../../copy/ko";
import { useAuthStore } from "../../stores/auth";
import { useUserStore } from "../../stores/user";

const router = useRouter();
const authStore = useAuthStore();
const userStore = useUserStore();

// refreshToken persisted to localStorage (architecture.md §5, useAuth.ts pattern)
const REFRESH_TOKEN_KEY = "mf_rt";
function persistRefreshToken(token: string): void {
  if (typeof localStorage !== "undefined") {
    localStorage.setItem(REFRESH_TOKEN_KEY, token);
  }
}

const mode = ref<"register" | "login">("register");
const email = ref("");
const password = ref("");
const isLoading = ref(false);
const error = ref<string | null>(null);

// S-FC §이탈·재개 정책: persisted step + mirrorOnboardingVisited로 재개 지점 결정.
// 거울 4영역(P006) 이탈 후 재진입 시 → 더 묻지 않고 메인 안착 (line 96).
function resolveResumeRoute(payload: {
  onboardingCompleted: boolean;
  onboardingStep: "partner_select" | "intimacy" | "basic_info" | "mirror" | "completed";
  mirrorOnboardingVisited: boolean;
}): string {
  if (payload.onboardingCompleted || payload.onboardingStep === "completed") return "/today";
  if (payload.onboardingStep === "mirror") {
    return payload.mirrorOnboardingVisited ? "/today" : "/onboarding/mirror-init";
  }
  const map: Record<string, string> = {
    partner_select: "/onboarding/partner",
    intimacy: "/onboarding/intimacy",
    basic_info: "/onboarding/basic-info",
  };
  return map[payload.onboardingStep] ?? "/onboarding/partner";
}

async function submit() {
  error.value = null;
  isLoading.value = true;
  try {
    if (mode.value === "register") {
      // Register then immediately log in
      await authApi.register({ email: email.value, password: password.value });
      const loginResult = await authApi.login({
        email: email.value,
        password: password.value,
      });
      authStore.setAccessToken(loginResult.accessToken);
      persistRefreshToken(loginResult.refreshToken);
      userStore.setOnboardingStep(loginResult.onboardingStep);
      userStore.setMirrorOnboardingVisited(loginResult.mirrorOnboardingVisited);
      // New users always start at partner select (S-FC.1)
      await router.push(resolveResumeRoute(loginResult));
    } else {
      // Login and resume from saved onboarding step
      const loginResult = await authApi.login({
        email: email.value,
        password: password.value,
      });
      authStore.setAccessToken(loginResult.accessToken);
      persistRefreshToken(loginResult.refreshToken);
      userStore.setOnboardingStep(loginResult.onboardingStep);
      userStore.setMirrorOnboardingVisited(loginResult.mirrorOnboardingVisited);
      await router.push(resolveResumeRoute(loginResult));
    }
  } catch (e) {
    error.value = e instanceof Error ? e.message : ko.common.error;
  } finally {
    isLoading.value = false;
  }
}
</script>

<style scoped>
.register-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: var(--spacing-8) var(--spacing-6);
  background: var(--color-bg-base);
  gap: var(--spacing-8);
}

.register-page__header {
  text-align: center;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-4);
}

.register-page__title {
  font-size: 3rem;
  color: var(--color-accent-gold);
  margin: 0;
  animation: card-breathe 2.5s ease-in-out infinite;
}

.register-page__subtitle {
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  margin: 0;
  line-height: var(--line-height-loose);
}

.register-page__tabs {
  display: flex;
  border-bottom: 1px solid rgba(232, 199, 126, 0.15);
  width: 100%;
  max-width: 360px;
}

.register-page__tab {
  flex: 1;
  padding: var(--spacing-3) var(--spacing-4);
  background: none;
  border: none;
  border-bottom: 2px solid transparent;
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  cursor: pointer;
  transition: color var(--transition-base), border-color var(--transition-base);
}

.register-page__tab--active {
  color: var(--color-accent-gold);
  border-bottom-color: var(--color-accent-gold);
}

.register-page__form {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-5);
  width: 100%;
  max-width: 360px;
}

.register-page__fieldset {
  border: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-2);
}

.register-page__label {
  font-family: var(--font-family-display);
  font-size: var(--font-size-xs);
  color: var(--color-accent-gold);
  letter-spacing: 0.05em;
}

.register-page__input {
  padding: var(--spacing-3) var(--spacing-4);
  background: var(--color-bg-surface);
  border: 1px solid rgba(232, 199, 126, 0.15);
  border-radius: var(--radius-base);
  color: var(--color-text-primary);
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  width: 100%;
  box-sizing: border-box;
}

.register-page__input:focus {
  outline: none;
  border-color: var(--color-accent-gold);
}

.register-page__error {
  font-family: var(--font-family-display);
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  text-align: center;
}

.register-page__cta {
  padding: var(--spacing-4);
  background: var(--color-accent-gold);
  color: var(--color-bg-base);
  font-family: var(--font-family-display);
  font-size: var(--font-size-base);
  border: none;
  border-radius: var(--radius-full);
  cursor: pointer;
  transition: opacity var(--transition-base);
}

.register-page__cta:disabled {
  opacity: 0.4;
  cursor: not-allowed;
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
