<template>
  <header class="app-header">
    <div class="app-header__lead">
      <RouterLink
        v-if="backTo"
        :to="backTo"
        class="app-header__action app-header__back"
        :aria-label="ko.nav.back"
      >
        <span aria-hidden="true">‹</span>
      </RouterLink>
      <slot name="left" />
    </div>
    <h1 class="app-header__title">
      <slot>{{ title }}</slot>
    </h1>
    <div class="app-header__actions">
      <!-- Scroll of destiny icon -->
      <RouterLink to="/scroll" class="app-header__action" :aria-label="ko.nav.scroll">
        <span aria-hidden="true">卷</span>
        <span v-if="hasScrollNotification" class="app-header__dot" aria-hidden="true" />
      </RouterLink>
      <!-- Settings icon -->
      <RouterLink to="/settings" class="app-header__action" :aria-label="ko.nav.settings">
        <span aria-hidden="true">⚙</span>
      </RouterLink>
    </div>
  </header>
</template>

<script setup lang="ts">
import { ko } from "../copy/ko";

withDefaults(
  defineProps<{
    title?: string;
    hasScrollNotification?: boolean;
    backTo?: string;
  }>(),
  {
    title: "",
    hasScrollNotification: false,
    backTo: "",
  }
);
</script>

<style scoped>
.app-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--spacing-4) var(--spacing-6);
  background: transparent;
}

.app-header__title {
  font-family: var(--font-family-display);
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-normal);
  color: var(--color-text-primary);
  letter-spacing: 0.05em;
  margin: 0;
}

.app-header__lead {
  display: flex;
  align-items: center;
  min-width: 2.5rem;
}

.app-header__actions {
  display: flex;
  align-items: center;
  gap: var(--spacing-3);
}

.app-header__action {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.5rem;
  height: 2.5rem;
  color: var(--color-text-secondary);
  text-decoration: none;
  font-size: var(--font-size-lg);
  transition: color var(--transition-base);
}

.app-header__action:hover {
  color: var(--color-accent-gold);
}

.app-header__back {
  font-size: 1.75rem;
  line-height: 1;
}

.app-header__dot {
  position: absolute;
  top: 0.25rem;
  right: 0.25rem;
  width: 0.4rem;
  height: 0.4rem;
  border-radius: var(--radius-full);
  background: var(--color-accent-gold);
  box-shadow: 0 0 6px rgba(232, 199, 126, 0.7);
}
</style>
