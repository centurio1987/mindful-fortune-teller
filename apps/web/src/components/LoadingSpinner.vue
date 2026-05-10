<template>
  <!-- Loading state: fading stars deepening (design-concept §6.3) -->
  <div class="loading-spinner" :class="`loading-spinner--${size}`" role="status" :aria-label="ko.common.loading">
    <span class="loading-spinner__star" aria-hidden="true">★</span>
    <span class="loading-spinner__star loading-spinner__star--2" aria-hidden="true">★</span>
    <span class="loading-spinner__star loading-spinner__star--3" aria-hidden="true">★</span>
    <span class="sr-only">{{ ko.common.loading }}</span>
  </div>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    size?: "sm" | "md" | "lg";
  }>(),
  {
    size: "md",
  }
);
</script>

<style scoped>
.loading-spinner {
  display: inline-flex;
  align-items: center;
  gap: 0.3em;
  color: var(--color-accent-gold);
}

.loading-spinner--sm {
  font-size: var(--font-size-xs);
}
.loading-spinner--md {
  font-size: var(--font-size-base);
}
.loading-spinner--lg {
  font-size: var(--font-size-xl);
}

.loading-spinner__star {
  animation: star-pulse 1.5s ease-in-out infinite;
  opacity: 0.3;
}

.loading-spinner__star--2 {
  animation-delay: 0.3s;
}

.loading-spinner__star--3 {
  animation-delay: 0.6s;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

@keyframes star-pulse {
  0%,
  100% {
    opacity: 0.3;
  }
  50% {
    opacity: 1;
  }
}
</style>
