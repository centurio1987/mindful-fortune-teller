<template>
  <!-- P011: Fortune list — today / monthly / yearly (S-DF-3) -->
  <div class="fortune-list-page">
    <AppHeader :title="ko.fortune.title" />
    <main class="fortune-list-page__main">
      <div class="fortune-list-page__tabs">
        <RouterLink to="/fortune/daily" class="fortune-list-page__tab" active-class="fortune-list-page__tab--active">
          {{ ko.today.todayFortune }}
        </RouterLink>
        <RouterLink to="/fortune/monthly" class="fortune-list-page__tab" active-class="fortune-list-page__tab--active">
          {{ ko.fortune.monthly }}
        </RouterLink>
        <RouterLink to="/fortune/yearly" class="fortune-list-page__tab" active-class="fortune-list-page__tab--active">
          {{ ko.fortune.yearly }}
        </RouterLink>
      </div>
      <RouterView />
    </main>
    <BottomNav />
  </div>
</template>

<script setup lang="ts">

</script>

<style scoped>
.fortune-list-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--color-bg-base);
  padding-bottom: 5rem;
}

.fortune-list-page__main {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.fortune-list-page__tabs {
  display: flex;
  border-bottom: 1px solid rgba(232, 199, 126, 0.1);
}

.fortune-list-page__tab {
  flex: 1;
  padding: var(--spacing-4);
  text-align: center;
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  text-decoration: none;
  transition: color var(--transition-base);
  border-bottom: 2px solid transparent;
}

.fortune-list-page__tab--active {
  color: var(--color-accent-gold);
  border-bottom-color: var(--color-accent-gold);
}
</style>
