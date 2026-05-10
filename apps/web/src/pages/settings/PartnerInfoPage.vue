<template>
  <!-- P032: Partner info — intimacy display + speech tone toggle -->
  <div class="partner-info-page">
    <AppHeader :title="ko.settings.partner" />
    <main class="partner-info-page__main">
      <div v-if="isLoading" class="partner-info-page__loading">
        <LoadingSpinner size="md" />
      </div>
      <template v-else-if="partner">
        <PartnerAvatarBackground
          :intimacy-score="intimacyScore"
          class="partner-info-page__avatar"
        >
          <span class="partner-info-page__partner-name">{{ partner.name }}</span>
        </PartnerAvatarBackground>

        <div class="partner-info-page__section">
          <p class="partner-info-page__label">{{ ko.settings.partnerIntimacy }}</p>
          <!-- ADR: no gamification counter — show bar instead -->
          <div class="partner-info-page__intimacy-bar">
            <div
              class="partner-info-page__intimacy-fill"
              :style="{ width: `${intimacyScore}%` }"
            />
          </div>
        </div>

        <div class="partner-info-page__section">
          <p class="partner-info-page__label">{{ ko.settings.partnerSpeechTone }}</p>
          <div class="partner-info-page__tone-row">
            <button
              type="button"
              class="partner-info-page__tone-btn"
              :class="{ 'partner-info-page__tone-btn--active': speechTone === 'formal' }"
              @click="changeTone('formal')"
            >
              {{ ko.settings.partnerSpeechFormal }}
            </button>
            <button
              type="button"
              class="partner-info-page__tone-btn"
              :class="{ 'partner-info-page__tone-btn--active': speechTone === 'casual' }"
              @click="changeTone('casual')"
            >
              {{ ko.settings.partnerSpeechCasual }}
            </button>
          </div>
        </div>
      </template>
    </main>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import { apiFetch } from "../../api/client";
import { useCurrentPartner } from "../../composables/useCurrentPartner";

const { partner, intimacyScore, loadPartner, isLoading } = useCurrentPartner();
const speechTone = ref<"formal" | "casual">("formal");

onMounted(async () => {
  await loadPartner();
  if (partner.value) {
    speechTone.value =
      (partner.value as { speechTone?: "formal" | "casual" }).speechTone ?? "formal";
  }
});

async function changeTone(tone: "formal" | "casual") {
  speechTone.value = tone;
  try {
    const { useAuthStore } = await import("../../stores/auth");
    const authStore = useAuthStore();
    if (!authStore.accessToken) return;
    await apiFetch("/partners/me/speech-tone", {
      method: "PUT",
      body: JSON.stringify({ speechTone: tone }),
      token: authStore.accessToken,
    });
  } catch {
    // Best-effort
  }
}
</script>

<style scoped>
.partner-info-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--color-bg-base);
}

.partner-info-page__main {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-6);
  padding: var(--spacing-8) var(--spacing-6);
}

.partner-info-page__loading {
  display: flex;
  justify-content: center;
  padding: var(--spacing-12);
}

.partner-info-page__avatar {
  align-self: center;
  width: 7rem;
  height: 7rem;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.partner-info-page__partner-name {
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  color: var(--color-text-primary);
  text-align: center;
}

.partner-info-page__section {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-3);
  padding: var(--spacing-5) var(--spacing-6);
  background: var(--color-bg-surface);
  border: 1px solid rgba(232, 199, 126, 0.08);
  border-radius: var(--radius-base);
}

.partner-info-page__label {
  font-family: var(--font-family-display);
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  margin: 0;
}

.partner-info-page__intimacy-bar {
  height: 4px;
  background: rgba(232, 199, 126, 0.1);
  border-radius: 2px;
  overflow: hidden;
}

.partner-info-page__intimacy-fill {
  height: 100%;
  background: var(--color-accent-gold);
  border-radius: 2px;
  transition: width var(--transition-base);
}

.partner-info-page__tone-row {
  display: flex;
  gap: var(--spacing-3);
}

.partner-info-page__tone-btn {
  flex: 1;
  padding: var(--spacing-3);
  background: var(--color-bg-elevated);
  border: 1px solid rgba(232, 199, 126, 0.1);
  border-radius: var(--radius-base);
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  cursor: pointer;
  transition: border-color var(--transition-base), color var(--transition-base);
}

.partner-info-page__tone-btn--active {
  border-color: var(--color-accent-gold);
  color: var(--color-accent-gold);
}
</style>
