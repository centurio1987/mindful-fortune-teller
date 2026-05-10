<template>
  <!-- P012: Daily fortune detail — reveal + action frame (S-DF-1, S-DF-2) -->
  <div class="daily-fortune-page">
    <div v-if="isLoading" class="daily-fortune-page__loading">
      <LoadingSpinner size="lg" />
    </div>
    <template v-else-if="fortune">
      <FortuneCard
        :card-name="fortune.cardName ?? ''"
        :headline-text="fortune.headlineText ?? ''"
        :revealed="true"
      />
      <div v-if="fortune.viewed && fortune.fullContent" class="daily-fortune-page__content">
        <p class="daily-fortune-page__full-content">{{ fortune.fullContent }}</p>
        <!-- Action frame (S-DF-1.2: 조심·집중·예방 행동 프레임) -->
        <div v-if="actionFrame" class="daily-fortune-page__action-frame">
          <span class="daily-fortune-page__action-label">{{ actionFrame }}</span>
        </div>
        <!-- Talk with partner (S-DF-2: fortune-based conversation) -->
        <RouterLink
          :to="{ path: '/soulmate/fortune-chat', query: { source: 'daily' } }"
          class="daily-fortune-page__chat-link"
        >
          {{ ko.soulmate.chat }}
        </RouterLink>
      </div>
    </template>
    <div v-else class="daily-fortune-page__empty">
      <p>{{ ko.fortune.notReady }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from "vue";
import { useTodayFortune } from "../../composables/useTodayFortune";

const { todayFortune: fortune, isLoading, loadTodayFortune, revealFortune } = useTodayFortune();

// Auto-reveal on page entry (S-DF-1: POST /fortune/today/view on page load)
onMounted(async () => {
  await loadTodayFortune();
  if (fortune.value && !fortune.value.viewed) {
    await revealFortune();
  }
});

const actionFrame = computed(() => {
  const af = (fortune.value as { actionFrame?: { label?: string } } | null)?.actionFrame;
  return af?.label ?? null;
});
</script>

<style scoped>
.daily-fortune-page {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-6);
  padding: var(--spacing-6);
}

.daily-fortune-page__loading {
  display: flex;
  justify-content: center;
  padding: var(--spacing-16);
}

.daily-fortune-page__content {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-6);
}

.daily-fortune-page__full-content {
  font-family: var(--font-family-display);
  font-size: var(--font-size-base);
  color: var(--color-text-primary);
  line-height: var(--line-height-loose);
  margin: 0;
}

.daily-fortune-page__action-frame {
  padding: var(--spacing-3) var(--spacing-5);
  border-left: 2px solid var(--color-accent-gold);
}

.daily-fortune-page__action-label {
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  color: var(--color-accent-gold);
  letter-spacing: 0.05em;
}

.daily-fortune-page__chat-link {
  display: block;
  text-align: center;
  padding: var(--spacing-4);
  border: 1px solid rgba(232, 199, 126, 0.3);
  border-radius: var(--radius-full);
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  color: var(--color-accent-gold);
  text-decoration: none;
}

.daily-fortune-page__empty {
  padding: var(--spacing-16) var(--spacing-6);
  text-align: center;
}

.daily-fortune-page__empty p {
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}
</style>
