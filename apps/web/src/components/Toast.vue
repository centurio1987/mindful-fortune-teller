<template>
  <Teleport to="body">
    <Transition name="toast">
      <div
        v-if="visible"
        class="toast"
        :class="`toast--${type}`"
        role="alert"
        aria-live="polite"
      >
        <span class="toast__icon" aria-hidden="true">{{ iconMap[type] }}</span>
        <span class="toast__message">{{ message }}</span>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";

const props = withDefaults(
  defineProps<{
    message: string;
    type?: "info" | "success" | "error";
    duration?: number;
  }>(),
  {
    type: "info",
    duration: 3000,
  }
);

const emit = defineEmits<{
  close: [];
}>();

const visible = ref(false);

const iconMap = {
  info: "★",
  success: "★",
  error: "☾",
} as const;

onMounted(() => {
  visible.value = true;
  setTimeout(() => {
    visible.value = false;
    setTimeout(() => emit("close"), 300);
  }, props.duration);
});
</script>

<style scoped>
.toast {
  position: fixed;
  top: var(--spacing-6);
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: var(--spacing-2);
  padding: var(--spacing-3) var(--spacing-6);
  background: var(--color-bg-elevated);
  border: 1px solid rgba(232, 199, 126, 0.2);
  border-radius: var(--radius-full);
  color: var(--color-text-primary);
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  white-space: nowrap;
  z-index: var(--z-toast);
  box-shadow: var(--shadow-lg);
}

.toast--error {
  border-color: rgba(122, 118, 145, 0.4);
  color: var(--color-text-secondary);
}

.toast__icon {
  color: var(--color-accent-gold);
  font-size: var(--font-size-xs);
}

/* Transitions */
.toast-enter-active,
.toast-leave-active {
  transition: opacity var(--transition-base), transform var(--transition-base);
}

.toast-enter-from {
  opacity: 0;
  transform: translateX(-50%) translateY(-var(--spacing-4));
}

.toast-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(calc(-1 * var(--spacing-4)));
}
</style>
