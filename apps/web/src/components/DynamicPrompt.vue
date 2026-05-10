<template>
  <!-- Dynamic journal prompt (P019, P022) — appears above editor as a gentle suggestion -->
  <div v-if="prompt" class="dynamic-prompt">
    <span class="dynamic-prompt__star" aria-hidden="true">★</span>
    <p class="dynamic-prompt__text">{{ prompt }}</p>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  prompt?: string | null;
}>();
</script>

<style scoped>
.dynamic-prompt {
  display: flex;
  align-items: flex-start;
  gap: var(--spacing-2);
  padding: var(--spacing-4) var(--spacing-5);
  background: rgba(232, 199, 126, 0.06);
  border-left: 1px solid rgba(232, 199, 126, 0.3);
  border-radius: 0 var(--radius-base) var(--radius-base) 0;
  animation: prompt-appear 400ms ease-out;
}

.dynamic-prompt__star {
  color: var(--color-accent-gold);
  font-size: var(--font-size-xs);
  margin-top: 0.2em;
  flex-shrink: 0;
}

.dynamic-prompt__text {
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: var(--line-height-loose);
  margin: 0;
}

@keyframes prompt-appear {
  from {
    opacity: 0;
    transform: translateY(var(--spacing-2));
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>
