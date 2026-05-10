<template>
  <!-- P010: Main home — today's fortune card (S-DF-1.1) -->
  <div class="home-page">
    <AppHeader :has-scroll-notification="hasNewNotification" />
    <main class="home-page__main">
      <div v-if="isLoading" class="home-page__loading">
        <LoadingSpinner size="lg" />
      </div>
      <div v-else class="home-page__card-wrapper">
        <FortuneCard
          :card-name="fortune?.cardName ?? ''"
          :headline-text="fortune?.headlineText ?? ko.fortune.notReady"
          :revealed="fortune?.viewed ?? false"
          :interactive="!(fortune?.viewed ?? false)"
          @reveal="revealFortune"
        />
      </div>
      <p v-if="error" class="home-page__error">{{ error }}</p>
      <div v-if="fortune?.viewed" class="home-page__actions">
        <RouterLink to="/fortune/daily" class="home-page__action-link">
          {{ ko.fortune.reveal }}
        </RouterLink>
      </div>
    </main>
    <BottomNav />
    <ChangeNotificationToast :notification="pendingToast" @dismiss="dismissToast" />
  </div>
</template>

<script setup lang="ts">
import { onMounted } from "vue";
import { useChangeNotification } from "../composables/useChangeNotification";
import { useTodayFortune } from "../composables/useTodayFortune";

const {
  todayFortune: fortune,
  loadTodayFortune,
  revealFortune,
  isLoading,
  error,
} = useTodayFortune();
const {
  pendingToast,
  hasNew: hasNewNotification,
  loadNotifications,
  dismissToast,
} = useChangeNotification();

onMounted(async () => {
  await Promise.all([loadTodayFortune(), loadNotifications()]);
});
</script>

<style scoped>
.home-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--color-bg-base);
  padding-bottom: 5rem; /* bottom nav height */
}

.home-page__main {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--spacing-8);
  padding: var(--spacing-8) var(--spacing-6);
}

.home-page__loading {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 1;
}

.home-page__card-wrapper {
  display: flex;
  justify-content: center;
  width: 100%;
}

.home-page__actions {
  display: flex;
  justify-content: center;
}

.home-page__action-link {
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  color: var(--color-accent-gold);
  text-decoration: none;
  letter-spacing: 0.05em;
  padding: var(--spacing-2) var(--spacing-6);
  border: 1px solid rgba(232, 199, 126, 0.3);
  border-radius: var(--radius-full);
}

.home-page__error {
  font-family: var(--font-family-body);
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  text-align: center;
  margin: 0;
  line-height: var(--line-height-loose);
}
</style>
