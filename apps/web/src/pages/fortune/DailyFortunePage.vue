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
        <div v-if="hasActionFrame" class="daily-fortune-page__action-frame">
          <div v-if="actionFrame?.careful" class="daily-fortune-page__action-item">
            <span class="daily-fortune-page__action-label">{{ ko.fortune.actionCareful }}</span>
            <span class="daily-fortune-page__action-text">{{ actionFrame.careful }}</span>
          </div>
          <div v-if="actionFrame?.focus" class="daily-fortune-page__action-item">
            <span class="daily-fortune-page__action-label">{{ ko.fortune.actionFocus }}</span>
            <span class="daily-fortune-page__action-text">{{ actionFrame.focus }}</span>
          </div>
          <div v-if="actionFrame?.prevent" class="daily-fortune-page__action-item">
            <span class="daily-fortune-page__action-label">{{ ko.fortune.actionPrevent }}</span>
            <span class="daily-fortune-page__action-text">{{ actionFrame.prevent }}</span>
          </div>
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
  const af = (
    fortune.value as {
      actionFrame?: { careful: string | null; focus: string | null; prevent: string | null };
    } | null
  )?.actionFrame;
  return af ?? null;
});

const hasActionFrame = computed(() => {
  const af = actionFrame.value;
  return Boolean(af && (af.careful || af.focus || af.prevent));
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
  display: flex;
  flex-direction: column;
  gap: var(--spacing-3);
  padding: var(--spacing-4) var(--spacing-5);
  border-left: 2px solid var(--color-accent-gold);
}

.daily-fortune-page__action-item {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-1);
}

.daily-fortune-page__action-label {
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  color: var(--color-accent-gold);
  letter-spacing: 0.05em;
}

.daily-fortune-page__action-text {
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  color: var(--color-text-primary);
  line-height: var(--line-height-loose);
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
