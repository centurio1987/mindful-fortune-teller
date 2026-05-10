<template>
  <nav class="bottom-nav" role="navigation" :aria-label="ko.nav.ariaLabel">
    <RouterLink
      v-for="tab in tabs"
      :key="tab.to"
      :to="tab.to"
      class="bottom-nav__item"
      :aria-label="tab.label"
      active-class="bottom-nav__item--active"
    >
      <span class="bottom-nav__icon" aria-hidden="true">{{ tab.icon }}</span>
      <span class="bottom-nav__label">{{ tab.label }}</span>
    </RouterLink>
  </nav>
</template>

<script setup lang="ts">
import ko from "../copy/ko";

const tabs = [
  { to: "/today", icon: "☾", label: ko.nav.today },
  { to: "/fortune", icon: "▭", label: ko.nav.fortune },
  { to: "/soulmate", icon: "★", label: ko.nav.soulmate },
  { to: "/journal", icon: "卷", label: ko.nav.journal },
  { to: "/mirror", icon: "◎", label: ko.nav.mirror },
] as const;
</script>

<style scoped>
.bottom-nav {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  display: flex;
  align-items: center;
  justify-content: space-around;
  padding: var(--spacing-2) var(--spacing-4);
  background: var(--color-bg-surface);
  border-top: 1px solid rgba(232, 199, 126, 0.12);
  z-index: var(--z-sticky);
}

.bottom-nav__item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--spacing-1);
  padding: var(--spacing-2) var(--spacing-3);
  color: var(--color-text-muted);
  text-decoration: none;
  transition: color var(--transition-base);
}

.bottom-nav__item--active {
  color: var(--color-accent-gold);
}

.bottom-nav__icon {
  font-size: var(--font-size-lg);
  line-height: 1;
}

.bottom-nav__label {
  font-size: var(--font-size-xs);
  font-family: var(--font-family-display);
  letter-spacing: 0.05em;
}
</style>
