<template>
  <!-- P004: First greeting from AI partner (S-FC.3) -->
  <div class="greeting-page">
    <PartnerAvatarBackground
      :partner-id="partnerId"
      :partner-name="partnerName"
    />
    <div class="greeting-page__message">
      <p class="greeting-page__ai-text">{{ aiGreeting }}</p>
    </div>
    <div class="greeting-page__choices">
      <button
        v-for="choice in choices"
        :key="choice"
        type="button"
        class="greeting-page__choice"
        @click="respond(choice)"
      >
        {{ choice }}
      </button>
    </div>
    <button type="button" class="greeting-page__continue" @click="goNext">
      {{ ko.common.confirm }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useRouter } from "vue-router";
import { usePartnerStore } from "../../stores/partner";
import { ko } from "../../copy/ko";

const router = useRouter();
const partnerStore = usePartnerStore();

const partnerId = computed(() => partnerStore.selectedPartner?.nameEn?.toLowerCase() ?? "ara");
const partnerName = computed(() => partnerStore.selectedPartner?.name ?? "");
const isCasual = computed(() => partnerStore.speechTone === "casual");

// S-FC.3: greeting text and choices switch by speech tone
const aiGreeting = computed(() =>
  isCasual.value ? ko.onboarding.greetingAiFirstCasual : ko.onboarding.greetingAiFirst
);
const choices = computed(() =>
  isCasual.value
    ? ["반가워", "잘 부탁해", "기대돼"]
    : ["반가워요", "잘 부탁해요", "기대돼요"]
);

function respond(_choice: string) {
  // User response noted — advance
  void router.push("/onboarding/basic-info");
}

function goNext() {
  void router.push("/onboarding/basic-info");
}
</script>

<style scoped>
.greeting-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  padding: var(--spacing-8) var(--spacing-6);
  background: var(--color-bg-base);
  gap: var(--spacing-6);
}

.greeting-page__message {
  padding: var(--spacing-5) var(--spacing-6);
  background: var(--color-bg-surface);
  border-radius: var(--radius-lg);
  border: 1px solid rgba(232, 199, 126, 0.1);
}

.greeting-page__ai-text {
  font-family: var(--font-family-display);
  font-size: var(--font-size-base);
  color: var(--color-text-primary);
  line-height: var(--line-height-loose);
  margin: 0;
}

.greeting-page__choices {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-3);
}

.greeting-page__choice {
  padding: var(--spacing-3) var(--spacing-5);
  background: var(--color-bg-elevated);
  border: 1px solid rgba(232, 199, 126, 0.1);
  border-radius: var(--radius-full);
  color: var(--color-text-secondary);
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  cursor: pointer;
  text-align: left;
  transition: border-color var(--transition-fast);
}

.greeting-page__choice:hover {
  border-color: rgba(232, 199, 126, 0.3);
  color: var(--color-text-primary);
}

.greeting-page__continue {
  margin-top: auto;
  width: 100%;
  padding: var(--spacing-4);
  background: transparent;
  border: 1px solid rgba(232, 199, 126, 0.3);
  border-radius: var(--radius-full);
  color: var(--color-text-muted);
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  cursor: pointer;
}
</style>
