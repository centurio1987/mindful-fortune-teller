<template>
  <!-- P028: Scroll reflection — 3-branch cycle (S-SD-3) -->
  <!-- ADR: ambiguous branch → /soulmate. maintain/change → next chapter trigger -->
  <div class="reflection-page">
    <AppHeader :title="ko.scroll.reflectionTitle" />
    <main class="reflection-page__main">
      <p class="reflection-page__hint">{{ ko.scroll.reflectionHint }}</p>
      <div class="reflection-page__branches">
        <button
          type="button"
          class="reflection-page__branch"
          :class="{ 'reflection-page__branch--selected': selected === 'maintain' }"
          @click="select('maintain')"
        >
          <span class="reflection-page__branch-icon">☯</span>
          <span class="reflection-page__branch-label">{{ ko.scroll.branchMaintain }}</span>
          <span class="reflection-page__branch-desc">{{ ko.scroll.branchMaintainDesc }}</span>
        </button>
        <button
          type="button"
          class="reflection-page__branch"
          :class="{ 'reflection-page__branch--selected': selected === 'change' }"
          @click="select('change')"
        >
          <span class="reflection-page__branch-icon">✦</span>
          <span class="reflection-page__branch-label">{{ ko.scroll.branchChange }}</span>
          <span class="reflection-page__branch-desc">{{ ko.scroll.branchChangeDesc }}</span>
        </button>
        <button
          type="button"
          class="reflection-page__branch reflection-page__branch--ambiguous"
          :class="{ 'reflection-page__branch--selected': selected === 'ambiguous' }"
          @click="select('ambiguous')"
        >
          <span class="reflection-page__branch-icon">☾</span>
          <span class="reflection-page__branch-label">{{ ko.scroll.branchAmbiguous }}</span>
          <span class="reflection-page__branch-desc">{{ ko.scroll.branchAmbiguousDesc }}</span>
        </button>
      </div>
      <button
        v-if="selected"
        type="button"
        class="reflection-page__confirm"
        :disabled="isSubmitting"
        @click="confirmReflection"
      >
        {{ isSubmitting ? ko.common.loading : ko.scroll.reflectionConfirm }}
      </button>
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { apiFetch } from "../../api/client";
import { useAuthStore } from "../../stores/auth";

type Branch = "maintain" | "change" | "ambiguous";

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();

const chapterId = route.query.chapterId as string;
const pageId = route.query.pageId as string;

const selected = ref<Branch | null>(null);
const isSubmitting = ref(false);

function select(branch: Branch) {
  selected.value = branch;
}

async function confirmReflection() {
  if (!selected.value || !authStore.accessToken) return;
  isSubmitting.value = true;
  try {
    await apiFetch(`/scroll/${chapterId}/pages/${pageId}/reflection`, {
      method: "POST",
      body: JSON.stringify({ branch: selected.value }),
      token: authStore.accessToken,
    });
    // S-SD-3: ambiguous → soulmate for dialogue; maintain/change → home
    if (selected.value === "ambiguous") {
      void router.push("/soulmate");
    } else {
      void router.push("/today");
    }
  } catch {
    // Best-effort — still navigate
    if (selected.value === "ambiguous") {
      void router.push("/soulmate");
    } else {
      void router.push("/today");
    }
  } finally {
    isSubmitting.value = false;
  }
}
</script>

<style scoped>
.reflection-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--color-bg-base);
}

.reflection-page__main {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-6);
  padding: var(--spacing-8) var(--spacing-6);
}

.reflection-page__hint {
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  text-align: center;
  margin: 0;
}

.reflection-page__branches {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-3);
}

.reflection-page__branch {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--spacing-1);
  padding: var(--spacing-5) var(--spacing-6);
  background: var(--color-bg-surface);
  border: 1px solid rgba(232, 199, 126, 0.08);
  border-radius: var(--radius-base);
  cursor: pointer;
  text-align: left;
  transition: border-color var(--transition-base), background var(--transition-base);
}

.reflection-page__branch:hover {
  border-color: rgba(232, 199, 126, 0.2);
}

.reflection-page__branch--selected {
  border-color: var(--color-accent-gold);
  background: var(--color-bg-elevated);
}

.reflection-page__branch-icon {
  font-size: var(--font-size-lg);
  color: var(--color-accent-gold);
}

.reflection-page__branch-label {
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  color: var(--color-text-primary);
}

.reflection-page__branch-desc {
  font-family: var(--font-family-display);
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.reflection-page__confirm {
  padding: var(--spacing-4) var(--spacing-8);
  background: var(--color-accent-gold);
  border: none;
  border-radius: var(--radius-pill);
  color: var(--color-bg-base);
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  cursor: pointer;
  align-self: center;
  transition: opacity var(--transition-base);
}

.reflection-page__confirm:disabled {
  opacity: 0.5;
  cursor: default;
}
</style>
