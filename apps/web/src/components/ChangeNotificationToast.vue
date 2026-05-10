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
        <button
          type="button"
          class="change-notification-toast__close"
          :aria-label="ko.common.cancel"
          @click="dismiss"
        >
          ×
        </button>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import type { ChangeNotification } from "../types/notification";

defineProps<{
  notification: ChangeNotification | null;
}>();

const emit = defineEmits<{
  dismiss: [];
}>();

function dismiss() {
  emit("dismiss");
}
</script>

<style scoped>
.change-notification-toast {
  position: fixed;
  bottom: calc(var(--spacing-16) + var(--spacing-4)); /* above bottom nav */
  left: var(--spacing-4);
  right: var(--spacing-4);
  display: flex;
  align-items: flex-start;
  gap: var(--spacing-3);
  padding: var(--spacing-4) var(--spacing-5);
  background: var(--color-bg-elevated);
  border: 1px solid rgba(232, 199, 126, 0.2);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
  z-index: var(--z-toast);
  max-width: 480px;
  margin: 0 auto;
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

.change-notification-toast__close {
  background: none;
  border: none;
  color: var(--color-text-muted);
  cursor: pointer;
  font-size: var(--font-size-lg);
  line-height: 1;
  padding: 0;
  flex-shrink: 0;
  transition: color var(--transition-fast);
}

.change-notification-toast__close:hover {
  color: var(--color-text-secondary);
}

/* Transitions */
.change-toast-enter-active,
.change-toast-leave-active {
  transition: opacity var(--transition-base), transform var(--transition-base);
}

.change-toast-enter-from {
  opacity: 0;
  transform: translateY(var(--spacing-4));
}

.change-toast-leave-to {
  opacity: 0;
  transform: translateY(var(--spacing-4));
}
</style>
