<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="modelValue" class="modal-overlay" @click.self="handleClose">
        <div class="modal" role="dialog" :aria-modal="true" :aria-label="title">
          <div v-if="title" class="modal__header">
            <h2 class="modal__title">{{ title }}</h2>
          </div>
          <div class="modal__body">
            <slot />
          </div>
          <div v-if="$slots.footer" class="modal__footer">
            <slot name="footer" />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    modelValue: boolean;
    title?: string;
    closeOnOverlay?: boolean;
  }>(),
  {
    title: undefined,
    closeOnOverlay: true,
  }
);

const emit = defineEmits<{
  "update:modelValue": [value: boolean];
}>();

function handleClose() {
  if (props.closeOnOverlay) {
    emit("update:modelValue", false);
  }
}
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(14, 17, 38, 0.85);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: var(--z-modal);
  padding: var(--spacing-6);
}

.modal {
  background: var(--color-bg-surface);
  border: 1px solid rgba(232, 199, 126, 0.15);
  border-radius: var(--radius-lg);
  max-width: 480px;
  width: 100%;
  box-shadow: var(--shadow-lg);
}

.modal__header {
  padding: var(--spacing-6) var(--spacing-6) 0;
}

.modal__title {
  font-family: var(--font-family-display);
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-normal);
  color: var(--color-text-primary);
  margin: 0;
}

.modal__body {
  padding: var(--spacing-6);
  color: var(--color-text-secondary);
  font-family: var(--font-family-display);
  line-height: var(--line-height-loose);
}

.modal__footer {
  padding: 0 var(--spacing-6) var(--spacing-6);
  display: flex;
  justify-content: flex-end;
  gap: var(--spacing-3);
}

/* Transitions */
.modal-enter-active,
.modal-leave-active {
  transition: opacity var(--transition-slow);
}

.modal-enter-active .modal,
.modal-leave-active .modal {
  transition: transform var(--transition-slow), opacity var(--transition-slow);
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-from .modal {
  transform: translateY(var(--spacing-4));
  opacity: 0;
}

.modal-leave-to .modal {
  transform: translateY(var(--spacing-4));
  opacity: 0;
}
</style>
