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
import * as userApi from "../../api/user.api";
import { useAuth } from "../../composables/useAuth";
import { useAuthStore } from "../../stores/auth";
import { useUserStore } from "../../stores/user";

const router = useRouter();
const { isLoggedIn, refreshAccessToken } = useAuth();
const authStore = useAuthStore();
const userStore = useUserStore();

// S-FC §이탈·재개 정책 (line 95-97): 로그인된 사용자는 저장된 onboardingStep + mirrorOnboardingVisited
// 조합으로 재개 지점이 결정된다. 무조건 /today로 보내면 미완 사용자가 온보딩을 건너뛰는 회귀가 발생.
function resolveResumeRoute(profile: {
  onboardingCompleted: boolean;
  onboardingStep: "partner_select" | "intimacy" | "basic_info" | "mirror" | "completed";
  mirrorOnboardingVisited: boolean;
}): string {
  if (profile.onboardingCompleted || profile.onboardingStep === "completed") return "/today";
  if (profile.onboardingStep === "mirror") {
    return profile.mirrorOnboardingVisited ? "/today" : "/onboarding/mirror-init";
  }
  const map: Record<string, string> = {
    partner_select: "/onboarding/partner",
    intimacy: "/onboarding/intimacy",
    basic_info: "/onboarding/basic-info",
  };
  return map[profile.onboardingStep] ?? "/onboarding/partner";
}

onMounted(async () => {
  // Brief delay for splash effect (design-concept §5: intentional 0.6-1.2s delay)
  await new Promise((r) => setTimeout(r, 800));

  // 저장된 refresh token으로 세션 복원 시도
  if (!isLoggedIn.value) {
    await refreshAccessToken();
  }

  if (!isLoggedIn.value) {
    // S-FC.1: new users go to register/login page first
    await router.push("/onboarding/register");
    return;
  }

  // 로그인 상태 — 사용자 프로필을 가져와 온보딩 재개 지점 결정
  try {
    const token = authStore.accessToken;
    if (!token) {
      await router.push("/onboarding/register");
      return;
    }
    const me = await userApi.getMe(token);
    userStore.setProfile(me);
    await router.push(resolveResumeRoute(me));
  } catch {
    // 프로필 조회 실패 시 안전하게 로그인 화면으로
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
