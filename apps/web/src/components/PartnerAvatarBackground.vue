<template>
  <!-- AI partner illustration with intimacy glow (design-concept §3.3 채널: 글로우 호흡) -->
  <div
    class="partner-avatar-bg"
    :class="`partner-avatar-bg--${partnerId}`"
    :style="glowStyle"
  >
    <div class="partner-avatar-bg__glow" :style="glowPulseStyle" aria-hidden="true" />
    <div class="partner-avatar-bg__illustration">
      <img
        v-if="illustrationUrl"
        :src="illustrationUrl"
        :alt="partnerName"
        class="partner-avatar-bg__image"
      />
      <span v-else class="partner-avatar-bg__placeholder" aria-label="partnerName">
        {{ partnerName?.[0] }}
      </span>
    </div>
    <slot />
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";

const props = withDefaults(
  defineProps<{
    partnerId?: string;
    partnerName?: string;
    illustrationUrl?: string;
    /** 0-100 intimacy — affects glow breathing amplitude per §3.3 */
    intimacyScore?: number;
  }>(),
  {
    partnerId: "ara",
    partnerName: undefined,
    illustrationUrl: undefined,
    intimacyScore: 0,
  }
);

// §3.3: glow breathing 1.00↔1.02 (early) to 1.00↔1.03 (late)
const glowAmplitude = computed(() => {
  const base = 1.02;
  const max = 1.03;
  return base + (max - base) * (props.intimacyScore / 100);
});

const glowStyle = computed(() => ({
  "--glow-amplitude": glowAmplitude.value,
}));

// ADR: glow pulse timing is CSS animation, amplitude fed via CSS variable
const glowPulseStyle = computed(() => ({
  "--partner-glow-color": `var(--color-partner-${props.partnerId})`,
}));
</script>

<style scoped>
.partner-avatar-bg {
  position: relative;
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.partner-avatar-bg__glow {
  position: absolute;
  top: 10%;
  left: 50%;
  transform: translateX(-50%);
  width: 60%;
  height: 60%;
  border-radius: var(--radius-full);
  background: radial-gradient(circle, var(--partner-glow-color, var(--color-accent-gold)) 0%, transparent 70%);
  opacity: 0.15;
  animation: partner-glow 2.5s ease-in-out infinite;
  pointer-events: none;
}

.partner-avatar-bg__illustration {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}

.partner-avatar-bg__image {
  width: 100%;
  height: auto;
  object-fit: contain;
  /* one-step back camera distance (design-concept §2) */
  filter: drop-shadow(0 8px 32px rgba(0, 0, 0, 0.5));
}

.partner-avatar-bg__placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 6rem;
  height: 6rem;
  border-radius: var(--radius-full);
  background: var(--color-bg-elevated);
  border: 1px solid rgba(232, 199, 126, 0.2);
  font-family: var(--font-family-display);
  font-size: var(--font-size-2xl);
  color: var(--color-accent-gold);
}

@keyframes partner-glow {
  0%,
  100% {
    transform: translateX(-50%) scale(1);
    opacity: 0.12;
  }
  50% {
    /* amplitude from §3.3: scales between 1.02 and 1.03 based on intimacy */
    transform: translateX(-50%) scale(var(--glow-amplitude, 1.02));
    opacity: 0.2;
  }
}
</style>
