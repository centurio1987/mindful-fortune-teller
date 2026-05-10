<template>
  <!-- P033: Memory management — view and delete AI memory items -->
  <div class="memory-management-page">
    <AppHeader :title="ko.settings.memory" back-to="/settings" />
    <main class="memory-management-page__main">
      <p class="memory-management-page__desc">{{ ko.settings.memoryDesc }}</p>
      <div v-if="isLoading" class="memory-management-page__loading">
        <LoadingSpinner size="md" />
      </div>
      <div v-else class="memory-management-page__list">
        <div
          v-for="item in memories"
          :key="item.id"
          class="memory-management-page__item"
        >
          <div class="memory-management-page__item-content">
            <span class="memory-management-page__item-type">{{ item.memoryType }}</span>
            <p class="memory-management-page__item-value">{{ item.value }}</p>
          </div>
          <button
            type="button"
            class="memory-management-page__item-delete"
            @click="deleteMemory(item.id)"
          >
            {{ ko.settings.memoryDelete }}
          </button>
        </div>
        <div v-if="memories.length === 0" class="memory-management-page__empty">
          <p>{{ ko.common.loading }}</p>
        </div>
      </div>
      <button
        v-if="memories.length > 0"
        type="button"
        class="memory-management-page__delete-all"
        @click="confirmDeleteAll"
      >
        {{ ko.settings.memoryDeleteAll }}
      </button>
      <!-- Confirm modal -->
      <Modal v-model="showConfirm" :title="ko.common.confirm">
        <p class="memory-management-page__confirm-text">{{ ko.settings.memoryDeleteConfirm }}</p>
        <template #footer>
          <button type="button" class="memory-management-page__confirm-btn" @click="deleteAll">
            {{ ko.common.delete }}
          </button>
          <button type="button" class="memory-management-page__cancel-btn" @click="showConfirm = false">
            {{ ko.common.cancel }}
          </button>
        </template>
      </Modal>
    </main>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import { apiFetch } from "../../api/client";
import { useAuthStore } from "../../stores/auth";

interface MemoryItem {
  id: string;
  memoryType: string;
  value: string;
}

const authStore = useAuthStore();
const memories = ref<MemoryItem[]>([]);
const isLoading = ref(true);
const showConfirm = ref(false);

onMounted(() => loadMemories());

async function loadMemories() {
  if (!authStore.accessToken) return;
  isLoading.value = true;
  try {
    const data = await apiFetch<{ memories: MemoryItem[] }>("/memory", {
      token: authStore.accessToken,
    });
    memories.value = data.memories ?? [];
  } catch {
    memories.value = [];
  } finally {
    isLoading.value = false;
  }
}

async function deleteMemory(id: string) {
  if (!authStore.accessToken) return;
  try {
    await apiFetch(`/memory/${id}`, {
      method: "DELETE",
      token: authStore.accessToken,
    });
    memories.value = memories.value.filter((m) => m.id !== id);
  } catch {
    // Best-effort
  }
}

function confirmDeleteAll() {
  showConfirm.value = true;
}

async function deleteAll() {
  if (!authStore.accessToken) return;
  showConfirm.value = false;
  try {
    await apiFetch("/memory", {
      method: "DELETE",
      token: authStore.accessToken,
    });
    memories.value = [];
  } catch {
    // Best-effort
  }
}
</script>

<style scoped>
.memory-management-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--color-bg-base);
}

.memory-management-page__main {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-4);
  padding: var(--spacing-4) var(--spacing-6);
}

.memory-management-page__desc {
  font-family: var(--font-family-display);
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  margin: 0;
}

.memory-management-page__loading {
  display: flex;
  justify-content: center;
  padding: var(--spacing-12);
}

.memory-management-page__list {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-2);
}

.memory-management-page__item {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--spacing-4);
  padding: var(--spacing-4) var(--spacing-5);
  background: var(--color-bg-surface);
  border: 1px solid rgba(232, 199, 126, 0.08);
  border-radius: var(--radius-base);
}

.memory-management-page__item-content {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-1);
  flex: 1;
}

.memory-management-page__item-type {
  font-family: var(--font-family-display);
  font-size: var(--font-size-xs);
  color: var(--color-accent-gold);
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.memory-management-page__item-value {
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  margin: 0;
}

.memory-management-page__item-delete {
  background: none;
  border: none;
  font-family: var(--font-family-display);
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  cursor: pointer;
  flex-shrink: 0;
  padding: 0;
  text-decoration: underline;
  text-decoration-color: transparent;
  transition: text-decoration-color var(--transition-base);
}

.memory-management-page__item-delete:hover {
  text-decoration-color: var(--color-text-muted);
}

.memory-management-page__empty {
  text-align: center;
  padding: var(--spacing-8);
}

.memory-management-page__empty p {
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  margin: 0;
}

.memory-management-page__delete-all {
  background: none;
  border: 1px solid rgba(232, 199, 126, 0.15);
  border-radius: var(--radius-base);
  padding: var(--spacing-3) var(--spacing-6);
  font-family: var(--font-family-display);
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  cursor: pointer;
  align-self: center;
  transition: border-color var(--transition-base);
}

.memory-management-page__delete-all:hover {
  border-color: rgba(232, 199, 126, 0.3);
}

.memory-management-page__confirm-text {
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  margin: 0;
}

.memory-management-page__confirm-btn {
  padding: var(--spacing-2) var(--spacing-5);
  background: none;
  border: 1px solid rgba(232, 199, 126, 0.3);
  border-radius: var(--radius-base);
  color: var(--color-text-muted);
  font-family: var(--font-family-display);
  font-size: var(--font-size-xs);
  cursor: pointer;
}

.memory-management-page__cancel-btn {
  padding: var(--spacing-2) var(--spacing-5);
  background: var(--color-accent-gold);
  border: none;
  border-radius: var(--radius-base);
  color: var(--color-bg-base);
  font-family: var(--font-family-display);
  font-size: var(--font-size-xs);
  cursor: pointer;
}
</style>
