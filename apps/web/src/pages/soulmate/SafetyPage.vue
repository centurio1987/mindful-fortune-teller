<template>
  <!-- P017: Safety line (S-SM-5) — crisis signal interceptor page -->
  <!-- ADR: NO auto-record to scroll or mirror (data-flow.md §2 alt block) -->
  <div class="safety-page">
    <div class="safety-page__content">
      <span class="safety-page__icon" aria-hidden="true">☾</span>
      <h1 class="safety-page__title">{{ ko.soulmate.safetyTitle }}</h1>
      <p class="safety-page__desc">{{ ko.soulmate.safetyDesc }}</p>
      <div class="safety-page__resource">
        <a href="tel:1393" class="safety-page__hotline" aria-label="자살예방상담전화 1393">
          <span class="safety-page__hotline-name">{{ ko.soulmate.safetyHotline }}</span>
          <span class="safety-page__hotline-desc">{{ ko.soulmate.safetyHotlineDesc }}</span>
        </a>
      </div>
    </div>
    <button type="button" class="safety-page__back" @click="goBack">
      {{ ko.soulmate.safetyBack }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from "vue-router";

const router = useRouter();

function goBack() {
  void router.push("/soulmate");
}
</script>

<style scoped>
.safety-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: var(--spacing-8) var(--spacing-6);
  background: var(--color-bg-base);
  gap: var(--spacing-8);
}

.safety-page__content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--spacing-6);
  text-align: center;
  max-width: 400px;
}

.safety-page__icon {
  font-size: 3rem;
  color: var(--color-accent-gold);
  opacity: 0.7;
}

.safety-page__title {
  font-family: var(--font-family-display);
  font-size: var(--font-size-xl);
  color: var(--color-text-primary);
  font-weight: var(--font-weight-normal);
  margin: 0;
}

.safety-page__desc {
  font-family: var(--font-family-display);
  font-size: var(--font-size-base);
  color: var(--color-text-secondary);
  line-height: var(--line-height-loose);
  margin: 0;
}

.safety-page__resource {
  width: 100%;
}

.safety-page__hotline {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--spacing-1);
  padding: var(--spacing-5) var(--spacing-6);
  background: var(--color-bg-surface);
  border: 1px solid rgba(232, 199, 126, 0.2);
  border-radius: var(--radius-lg);
  text-decoration: none;
  transition: border-color var(--transition-base);
}

.safety-page__hotline:hover {
  border-color: rgba(232, 199, 126, 0.4);
}

.safety-page__hotline-name {
  font-family: var(--font-family-display);
  font-size: var(--font-size-lg);
  color: var(--color-text-primary);
}

.safety-page__hotline-desc {
  font-family: var(--font-family-display);
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.safety-page__back {
  background: transparent;
  border: 1px solid rgba(232, 199, 126, 0.2);
  border-radius: var(--radius-full);
  color: var(--color-text-muted);
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  padding: var(--spacing-3) var(--spacing-6);
  cursor: pointer;
}
</style>
