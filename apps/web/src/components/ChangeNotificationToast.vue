<template>
  <!-- Global change notification toast for scroll/mirror changes -->
  <!-- design-concept §3.3: change is environmental, not badge-based (§1 "호명 > 표시") -->
  <Teleport to="body">
    <Transition name="change-toast">
      <div
        v-if="notification"
        class="change-notification-toast"
        role="status"
        aria-live="polite"
        @mouseenter="pause"
        @mouseleave="resume"
      >
        <span class="change-notification-toast__icon" aria-hidden="true">★</span>
        <div class="change-notification-toast__body">
          <p class="change-notification-toast__message">{{ notification.message }}</p>
          <RouterLink
            v-if="notification.linkTo"
            :to="notification.linkTo"
            class="change-notification-toast__link"
            @click="dismiss"
          >
            {{ notification.linkLabel ?? ko.common.confirm }}
          </RouterLink>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { onBeforeUnmount, watch } from "vue";
import type { ChangeNotification } from "../types/notification";

const props = defineProps<{
  notification: ChangeNotification | null;
}>();

const emit = defineEmits<{
  dismiss: [];
}>();

const AUTO_DISMISS_MS = 4000;
let timer: ReturnType<typeof setTimeout> | null = null;

function clearTimer() {
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
}

function startTimer() {
  clearTimer();
  timer = setTimeout(() => emit("dismiss"), AUTO_DISMISS_MS);
}

function pause() {
  clearTimer();
}

function resume() {
  if (props.notification) startTimer();
}

function dismiss() {
  clearTimer();
  emit("dismiss");
}

watch(
  () => props.notification?.id ?? null,
  (id) => {
    if (id) startTimer();
    else clearTimer();
  },
  { immediate: true }
);

onBeforeUnmount(clearTimer);
</script>

<style scoped>
.change-notification-toast {
  position: fixed;
  top: var(--spacing-4);
  right: var(--spacing-4);
  display: flex;
  align-items: flex-start;
  gap: var(--spacing-3);
  padding: var(--spacing-3) var(--spacing-4);
  background: var(--color-bg-elevated);
  border: 1px solid rgba(232, 199, 126, 0.2);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
  z-index: var(--z-toast);
  max-width: 320px;
}

.change-notification-toast__icon {
  color: var(--color-accent-gold);
  font-size: var(--font-size-sm);
  flex-shrink: 0;
  margin-top: 0.15em;
}

.change-notification-toast__body {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-2);
}

.change-notification-toast__message {
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  color: var(--color-text-primary);
  line-height: var(--line-height-base);
  margin: 0;
}

.change-notification-toast__link {
  font-family: var(--font-family-display);
  font-size: var(--font-size-xs);
  color: var(--color-accent-gold);
  text-decoration: none;
  letter-spacing: 0.05em;
}

.change-notification-toast__link:hover {
  text-decoration: underline;
}

/* Transitions — slide in/out from top */
.change-toast-enter-active,
.change-toast-leave-active {
  transition: opacity var(--transition-base), transform var(--transition-base);
}

.change-toast-enter-from {
  opacity: 0;
  transform: translateY(calc(-1 * var(--spacing-4)));
}

.change-toast-leave-to {
  opacity: 0;
  transform: translateY(calc(-1 * var(--spacing-4)));
}
</style>
