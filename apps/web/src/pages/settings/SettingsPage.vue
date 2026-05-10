<template>
  <!-- P029: Settings main -->
  <div class="settings-page">
    <AppHeader :title="ko.settings.title" />
    <main class="settings-page__main">
      <nav class="settings-page__nav">
        <RouterLink to="/settings/basic-info" class="settings-page__item">
          <span class="settings-page__item-label">{{ ko.settings.basicInfo }}</span>
          <span class="settings-page__item-arrow">›</span>
        </RouterLink>
        <RouterLink to="/settings/partner" class="settings-page__item">
          <span class="settings-page__item-label">{{ ko.settings.partner }}</span>
          <span class="settings-page__item-arrow">›</span>
        </RouterLink>
        <RouterLink to="/settings/notifications" class="settings-page__item">
          <span class="settings-page__item-label">{{ ko.settings.notifications }}</span>
          <span class="settings-page__item-arrow">›</span>
        </RouterLink>
        <RouterLink to="/settings/memory" class="settings-page__item">
          <span class="settings-page__item-label">{{ ko.settings.memory }}</span>
          <span class="settings-page__item-arrow">›</span>
        </RouterLink>
        <RouterLink to="/settings/accessibility" class="settings-page__item">
          <span class="settings-page__item-label">{{ ko.settings.accessibility }}</span>
          <span class="settings-page__item-arrow">›</span>
        </RouterLink>
        <button type="button" class="settings-page__item settings-page__logout" @click="handleLogout">
          <span class="settings-page__item-label settings-page__logout-label">{{ ko.settings.logout }}</span>
        </button>
      </nav>
    </main>
    <BottomNav />
  </div>
</template>

<script setup lang="ts">
import { useRouter } from "vue-router";
import { useAuth } from "../../composables/useAuth";

const router = useRouter();
const { logout } = useAuth();

async function handleLogout() {
  await logout();
  // Redirect to splash so user can log in again
  await router.push("/splash");
}
</script>

<style scoped>
.settings-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--color-bg-base);
  padding-bottom: 5rem; /* bottom nav height */
}

.settings-page__main {
  flex: 1;
  width: 100%;
  max-width: 100%;
  padding: var(--spacing-4) var(--spacing-6);
}

.settings-page__nav {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-2);
  width: 100%;
  min-width: 0;
}

.settings-page__item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--spacing-5) var(--spacing-6);
  background: var(--color-bg-surface);
  border: 1px solid rgba(232, 199, 126, 0.08);
  border-radius: var(--radius-base);
  text-decoration: none;
  transition: border-color var(--transition-base);
  cursor: pointer;
  /* Reset user-agent defaults for <button> rendered with this class.
     Without this the native button keeps its own font/color and a
     baseline that pushes the row past the nav's content box. */
  font: inherit;
  color: inherit;
  text-align: left;
  min-width: 0;
}

.settings-page__item:hover {
  border-color: rgba(232, 199, 126, 0.2);
}

.settings-page__item-label {
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  color: var(--color-text-primary);
}

.settings-page__item-arrow {
  font-size: var(--font-size-lg);
  color: var(--color-text-muted);
}

.settings-page__logout {
  background: none;
  border-color: transparent;
  margin-top: var(--spacing-4);
}

.settings-page__logout-label {
  color: var(--color-text-muted);
}
</style>
