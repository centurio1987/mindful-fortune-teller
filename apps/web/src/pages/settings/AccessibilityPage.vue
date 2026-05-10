<template>
  <!-- P034: Accessibility settings — reduce motion, font size -->
  <div class="accessibility-page">
    <AppHeader :title="ko.settings.accessibilityTitle" back-to="/settings" />
    <main class="accessibility-page__main">
      <label class="accessibility-page__row">
        <span class="accessibility-page__label">{{ ko.settings.accessibilityReduceMotion }}</span>
        <input
          v-model="reduceMotion"
          type="checkbox"
          class="accessibility-page__toggle"
          @change="applySettings"
        />
      </label>
      <div class="accessibility-page__section">
        <p class="accessibility-page__label">{{ ko.settings.accessibilityFontSize }}</p>
        <div class="accessibility-page__font-row">
          <button
            type="button"
            class="accessibility-page__font-btn"
            :class="{ 'accessibility-page__font-btn--active': fontSize === 'normal' }"
            @click="setFontSize('normal')"
          >
            {{ ko.settings.accessibilityFontNormal }}
          </button>
          <button
            type="button"
            class="accessibility-page__font-btn accessibility-page__font-btn--large-label"
            :class="{ 'accessibility-page__font-btn--active': fontSize === 'large' }"
            @click="setFontSize('large')"
          >
            {{ ko.settings.accessibilityFontLarge }}
          </button>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";

const reduceMotion = ref(false);
const fontSize = ref<"normal" | "large">("normal");

onMounted(() => {
  // SSR-safe: read from localStorage only in browser
  reduceMotion.value = localStorage.getItem("a11y-reduce-motion") === "true";
  fontSize.value = (localStorage.getItem("a11y-font-size") as "normal" | "large") ?? "normal";
  applySettings();
});

function applySettings() {
  localStorage.setItem("a11y-reduce-motion", String(reduceMotion.value));
  localStorage.setItem("a11y-font-size", fontSize.value);
  document.documentElement.classList.toggle("reduce-motion", reduceMotion.value);
  document.documentElement.classList.toggle("font-large", fontSize.value === "large");
}

function setFontSize(size: "normal" | "large") {
  fontSize.value = size;
  applySettings();
}
</script>

<style scoped>
.accessibility-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--color-bg-base);
}

.accessibility-page__main {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-3);
  padding: var(--spacing-4) var(--spacing-6);
}

.accessibility-page__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--spacing-5) var(--spacing-6);
  background: var(--color-bg-surface);
  border: 1px solid rgba(232, 199, 126, 0.08);
  border-radius: var(--radius-base);
  cursor: pointer;
}

.accessibility-page__section {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-3);
  padding: var(--spacing-5) var(--spacing-6);
  background: var(--color-bg-surface);
  border: 1px solid rgba(232, 199, 126, 0.08);
  border-radius: var(--radius-base);
}

.accessibility-page__label {
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  color: var(--color-text-primary);
  margin: 0;
}

.accessibility-page__toggle {
  width: 1.25rem;
  height: 1.25rem;
  accent-color: var(--color-accent-gold);
  cursor: pointer;
}

.accessibility-page__font-row {
  display: flex;
  gap: var(--spacing-3);
}

.accessibility-page__font-btn {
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

.accessibility-page__font-btn--large-label {
  font-size: var(--font-size-base);
}

.accessibility-page__font-btn--active {
  border-color: var(--color-accent-gold);
  color: var(--color-accent-gold);
}
</style>
