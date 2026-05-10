<template>
  <!-- P030: Notification settings -->
  <div class="notification-settings-page">
    <AppHeader :title="ko.settings.notifications" back-to="/settings" />
    <main class="notification-settings-page__main">
      <div v-if="isLoading" class="notification-settings-page__loading">
        <LoadingSpinner size="md" />
      </div>
      <div v-else class="notification-settings-page__list">
        <label class="notification-settings-page__row">
          <span class="notification-settings-page__label">{{ ko.settings.notifDaily }}</span>
          <input
            v-model="prefs.daily"
            type="checkbox"
            class="notification-settings-page__toggle"
            @change="savePrefs"
          />
        </label>
        <label class="notification-settings-page__row">
          <span class="notification-settings-page__label">{{ ko.settings.notifMilestone }}</span>
          <input
            v-model="prefs.milestone"
            type="checkbox"
            class="notification-settings-page__toggle"
            @change="savePrefs"
          />
        </label>
        <label class="notification-settings-page__row">
          <span class="notification-settings-page__label">{{ ko.settings.notifPartner }}</span>
          <input
            v-model="prefs.partner"
            type="checkbox"
            class="notification-settings-page__toggle"
            @change="savePrefs"
          />
        </label>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from "vue";
import { apiFetch } from "../../api/client";
import { useAuthStore } from "../../stores/auth";

const authStore = useAuthStore();
const isLoading = ref(true);

const prefs = reactive({
  daily: true,
  milestone: true,
  partner: true,
});

onMounted(async () => {
  if (!authStore.accessToken) return;
  try {
    const data = await apiFetch<typeof prefs>("/notifications/prefs", {
      token: authStore.accessToken,
    });
    prefs.daily = data.daily ?? true;
    prefs.milestone = data.milestone ?? true;
    prefs.partner = data.partner ?? true;
  } catch {
    // Use defaults
  } finally {
    isLoading.value = false;
  }
});

async function savePrefs() {
  if (!authStore.accessToken) return;
  try {
    await apiFetch("/notifications/prefs", {
      method: "PUT",
      body: JSON.stringify({ ...prefs }),
      token: authStore.accessToken,
    });
  } catch {
    // Best-effort
  }
}
</script>

<style scoped>
.notification-settings-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--color-bg-base);
}

.notification-settings-page__main {
  flex: 1;
  padding: var(--spacing-4) var(--spacing-6);
}

.notification-settings-page__loading {
  display: flex;
  justify-content: center;
  padding: var(--spacing-12);
}

.notification-settings-page__list {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-2);
}

.notification-settings-page__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--spacing-5) var(--spacing-6);
  background: var(--color-bg-surface);
  border: 1px solid rgba(232, 199, 126, 0.08);
  border-radius: var(--radius-base);
  cursor: pointer;
}

.notification-settings-page__label {
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  color: var(--color-text-primary);
}

.notification-settings-page__toggle {
  width: 1.25rem;
  height: 1.25rem;
  accent-color: var(--color-accent-gold);
  cursor: pointer;
}
</style>
