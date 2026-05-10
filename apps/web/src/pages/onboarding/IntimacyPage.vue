<template>
  <!-- P003: Intimacy question — formal vs casual (S-FC.2) -->
  <!-- ADR: AI never initiates casual speech; user must choose explicitly -->
  <div class="intimacy-page">
    <div class="intimacy-page__question">
      <p class="intimacy-page__label">{{ ko.onboarding.intimacyQuestion }}</p>
    </div>
    <div class="intimacy-page__choices">
      <button
        type="button"
        class="intimacy-page__choice"
        :class="{ 'intimacy-page__choice--selected': selected === 'formal' }"
        @click="select('formal')"
      >
        <span class="intimacy-page__choice-title">{{ ko.onboarding.intimacyFormal }}</span>
        <span class="intimacy-page__choice-desc">{{ ko.onboarding.intimacyFormalDesc }}</span>
      </button>
      <button
        type="button"
        class="intimacy-page__choice"
        :class="{ 'intimacy-page__choice--selected': selected === 'casual' }"
        @click="select('casual')"
      >
        <span class="intimacy-page__choice-title">{{ ko.onboarding.intimacyCasual }}</span>
        <span class="intimacy-page__choice-desc">{{ ko.onboarding.intimacyCasualDesc }}</span>
      </button>
    </div>
    <footer class="intimacy-page__footer">
      <button
        type="button"
        class="intimacy-page__cta"
        :disabled="!selected || isLoading"
        @click="confirm"
      >
        <LoadingSpinner v-if="isLoading" size="sm" />
        <span v-else>{{ ko.common.confirm }}</span>
      </button>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { useRouter } from "vue-router";
import { apiFetch } from "../../api/client";
import { useAuthStore } from "../../stores/auth";
import { usePartnerStore } from "../../stores/partner";

const router = useRouter();
const authStore = useAuthStore();
const partnerStore = usePartnerStore();
const selected = ref<"formal" | "casual" | null>(null);
const isLoading = ref(false);

function select(tone: "formal" | "casual") {
  selected.value = tone;
}

async function confirm() {
  if (!selected.value || !authStore.accessToken) return;
  isLoading.value = true;
  try {
    await apiFetch("/partners/speech-tone", {
      method: "PATCH",
      body: JSON.stringify({ speechTone: selected.value, userInitiated: true }),
      token: authStore.accessToken,
    });
    partnerStore.setSpeechTone(selected.value);
    await router.push("/onboarding/greeting");
  } catch {
    // Stay on page
  } finally {
    isLoading.value = false;
  }
}
</script>

<style scoped>
.intimacy-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: var(--spacing-8) var(--spacing-6);
  background: var(--color-bg-base);
  gap: var(--spacing-8);
}

.intimacy-page__question {
  text-align: center;
}

.intimacy-page__label {
  font-family: var(--font-family-display);
  font-size: var(--font-size-xl);
  color: var(--color-text-primary);
  margin: 0;
  line-height: var(--line-height-loose);
}

.intimacy-page__choices {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-4);
}

.intimacy-page__choice {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-1);
  padding: var(--spacing-5) var(--spacing-6);
  background: var(--color-bg-surface);
  border: 1px solid rgba(232, 199, 126, 0.1);
  border-radius: var(--radius-lg);
  cursor: pointer;
  text-align: left;
  transition: border-color var(--transition-base);
}

.intimacy-page__choice--selected {
  border-color: var(--color-accent-gold);
}

.intimacy-page__choice-title {
  font-family: var(--font-family-display);
  font-size: var(--font-size-base);
  color: var(--color-text-primary);
}

.intimacy-page__choice-desc {
  font-family: var(--font-family-display);
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.intimacy-page__footer {
  margin-top: auto;
}

.intimacy-page__cta {
  width: 100%;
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

.intimacy-page__cta:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
</style>
