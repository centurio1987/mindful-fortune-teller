<template>
  <!-- Card type layout: single focus, centered card (design-concept §7.1) -->
  <div
    class="fortune-card"
    :class="{
      'fortune-card--revealed': revealed,
      'fortune-card--interactive': interactive,
    }"
    @click="handleClick"
  >
    <div class="fortune-card__inner">
      <!-- Back face (unrevealed) -->
      <div class="fortune-card__face fortune-card__face--back" aria-hidden="true">
        <span class="fortune-card__symbol">★</span>
      </div>
      <!-- Front face (revealed) -->
      <div class="fortune-card__face fortune-card__face--front">
        <p v-if="cardName" class="fortune-card__name">{{ cardName }}</p>
        <div v-if="illustrationUrl" class="fortune-card__illustration">
          <img :src="illustrationUrl" :alt="cardName ?? ko.fortune.card" />
        </div>
        <p v-if="headlineText" class="fortune-card__headline">{{ headlineText }}</p>
        <slot />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    cardName?: string;
    illustrationUrl?: string;
    headlineText?: string;
    revealed?: boolean;
    interactive?: boolean;
  }>(),
  {
    cardName: undefined,
    illustrationUrl: undefined,
    headlineText: undefined,
    revealed: false,
    interactive: false,
  }
);

const emit = defineEmits<{
  reveal: [];
}>();

function handleClick() {
  if (props.interactive && !props.revealed) {
    emit("reveal");
  }
}
</script>

<style scoped>
.fortune-card {
  position: relative;
  width: 100%;
  max-width: 320px;
  aspect-ratio: 2 / 3;
  perspective: 1000px;
  cursor: default;
}

.fortune-card--interactive:not(.fortune-card--revealed) {
  cursor: pointer;
}

.fortune-card__inner {
  position: relative;
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
  transition: transform 600ms cubic-bezier(0.4, 0, 0.2, 1);
}

.fortune-card--revealed .fortune-card__inner {
  transform: rotateY(180deg);
}

.fortune-card__face {
  position: absolute;
  inset: 0;
  backface-visibility: hidden;
  border-radius: var(--radius-lg);
  overflow: hidden;
  border: 1px solid rgba(232, 199, 126, 0.15);
  box-shadow: var(--shadow-base);
}

.fortune-card__face--back {
  background: var(--color-bg-surface);
  display: flex;
  align-items: center;
  justify-content: center;
}

.fortune-card__symbol {
  font-size: 3rem;
  color: var(--color-accent-gold);
  opacity: 0.4;
  /* breathing animation: scale 1.00 ↔ 1.02 (design-concept §5) */
  animation: card-breathe 2.5s ease-in-out infinite;
}

.fortune-card__face--front {
  background: var(--color-bg-surface);
  transform: rotateY(180deg);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--spacing-4);
  padding: var(--spacing-6);
  text-align: center;
}

.fortune-card__name {
  font-family: var(--font-family-display);
  font-size: var(--font-size-xs);
  color: var(--color-accent-gold);
  letter-spacing: 0.15em;
  text-transform: uppercase;
  margin: 0;
}

.fortune-card__illustration {
  width: 100%;
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.fortune-card__illustration img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.fortune-card__headline {
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  color: var(--color-text-primary);
  line-height: var(--line-height-loose);
  margin: 0;
}

@keyframes card-breathe {
  0%,
  100% {
    transform: scale(1);
    opacity: 0.4;
  }
  50% {
    transform: scale(1.02);
    opacity: 0.6;
  }
}
</style>
