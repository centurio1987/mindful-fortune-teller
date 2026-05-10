<template>
  <!-- P009: Guide and notification permission (S-FC.7) -->
  <div class="guide-page">
    <header class="guide-page__header">
      <h1 class="guide-page__title">{{ ko.onboarding.guideTitle }}</h1>
    </header>
    <ul class="guide-page__features">
      <li class="guide-page__feature">
        <span class="guide-page__feature-icon" aria-hidden="true">卷</span>
        <span>{{ ko.onboarding.guideJournal }}</span>
      </li>
      <li class="guide-page__feature">
        <span class="guide-page__feature-icon" aria-hidden="true">◎</span>
        <span>{{ ko.onboarding.guideMirror }}</span>
      </li>
    </ul>
    <div class="guide-page__notification">
      <p class="guide-page__notification-text">{{ ko.onboarding.guideNotification }}</p>
      <div class="guide-page__notification-actions">
        <button type="button" class="guide-page__btn-allow" @click="allowNotification">
          {{ ko.onboarding.guideNotificationAllow }}
        </button>
        <button type="button" class="guide-page__btn-skip" @click="skipNotification">
          {{ ko.onboarding.guideNotificationSkip }}
        </button>
      </div>
    </div>
    <button type="button" class="guide-page__cta" @click="finish">
      {{ ko.onboarding.guideStart }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from "vue-router";
import * as userApi from "../../api/user.api";
import { useAuthStore } from "../../stores/auth";
import { useUserStore } from "../../stores/user";

const router = useRouter();
const authStore = useAuthStore();
const userStore = useUserStore();

function allowNotification() {
  // Request browser notification permission (SSR-safe: only in onMounted context, called by user action)
  if (typeof Notification !== "undefined") {
    void Notification.requestPermission();
  }
  void finish();
}

function skipNotification() {
  void finish();
}

// S-FC step 7: 마지막 화면에서 온보딩을 확정 종료. 이전 단계가 어떤 이유로 step을
// 진행시키지 못했더라도 여기서 서버·로컬 모두 'completed'로 맞춰 /today에서
// 인증 가드가 stale step을 보고 다시 온보딩 처음으로 돌려보내는 회귀를 방지한다.
async function finish() {
  if (authStore.accessToken) {
    try {
      const result = await userApi.completeOnboarding(authStore.accessToken);
      userStore.setOnboardingStep(result.onboardingStep);
    } catch {
      // 서버 마킹 실패해도 진행은 막지 않는다 — 다음 진입 시 splash가 /me로 재동기화한다.
    }
  }
  await router.push("/today");
}
</script>

<style scoped>
.guide-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  padding: var(--spacing-8) var(--spacing-6);
  background: var(--color-bg-base);
  gap: var(--spacing-8);
}

.guide-page__header {
  text-align: center;
}

.guide-page__title {
  font-family: var(--font-family-display);
  font-size: var(--font-size-xl);
  color: var(--color-text-primary);
  margin: 0;
  font-weight: var(--font-weight-normal);
}

.guide-page__features {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-4);
}

.guide-page__feature {
  display: flex;
  align-items: center;
  gap: var(--spacing-4);
  font-family: var(--font-family-display);
  font-size: var(--font-size-base);
  color: var(--color-text-secondary);
}

.guide-page__feature-icon {
  font-size: var(--font-size-xl);
  color: var(--color-accent-gold);
  width: 2rem;
  text-align: center;
  flex-shrink: 0;
}

.guide-page__notification {
  padding: var(--spacing-5);
  background: var(--color-bg-surface);
  border-radius: var(--radius-lg);
  border: 1px solid rgba(232, 199, 126, 0.1);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-4);
}

.guide-page__notification-text {
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  margin: 0;
}

.guide-page__notification-actions {
  display: flex;
  gap: var(--spacing-3);
}

.guide-page__btn-allow {
  flex: 2;
  padding: var(--spacing-3);
  background: var(--color-accent-gold);
  border: none;
  border-radius: var(--radius-full);
  color: var(--color-bg-base);
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  cursor: pointer;
}

.guide-page__btn-skip {
  flex: 1;
  padding: var(--spacing-3);
  background: transparent;
  border: 1px solid rgba(232, 199, 126, 0.2);
  border-radius: var(--radius-full);
  color: var(--color-text-muted);
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  cursor: pointer;
}

.guide-page__cta {
  margin-top: auto;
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
</style>
