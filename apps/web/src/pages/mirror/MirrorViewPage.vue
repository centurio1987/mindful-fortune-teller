<template>
  <!-- P023: Mirror view — 5 areas with 흐릿/또렷 display (S-JM-7, S-JM-8) -->
  <div class="mirror-view-page">
    <AppHeader :title="ko.mirror.title" />
    <main class="mirror-view-page__main">
      <div v-if="isLoading" class="mirror-view-page__loading">
        <LoadingSpinner size="md" />
      </div>
      <div v-else class="mirror-view-page__areas">
        <MirrorAreaCard
          v-for="area in areas"
          :key="area"
          :area="area"
          :tags="tagsByArea[area] ?? []"
          :editable="false"
          @click="openEdit(area)"
        />
      </div>
      <RouterLink to="/mirror/edit" class="mirror-view-page__edit-btn">
        {{ ko.mirror.edit }}
      </RouterLink>
    </main>
    <BottomNav />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from "vue";
import { useRouter } from "vue-router";
import { useMirror } from "../../composables/useMirror";

type MirrorArea = "important_people" | "life_scene" | "compass" | "nowadays";

const areas: MirrorArea[] = ["important_people", "life_scene", "compass", "nowadays"];

const router = useRouter();
const { mirror, isLoading, loadMirror } = useMirror();

const tagsByArea = computed(() => {
  const m = mirror.value as { tags?: { area: MirrorArea; id: string; content: string }[] } | null;
  const result: Partial<Record<MirrorArea, { id: string; content: string }[]>> = {};
  for (const tag of m?.tags ?? []) {
    if (!result[tag.area]) result[tag.area] = [];
    const areaArr = result[tag.area];
    if (areaArr) areaArr.push({ id: tag.id, content: tag.content });
  }
  return result;
});

onMounted(() => loadMirror());

function openEdit(_area: MirrorArea) {
  // Navigate to mirror edit page — area selection handled there (S-JM-7)
  void router.push("/mirror/edit");
}
</script>

<style scoped>
.mirror-view-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--color-bg-base);
  padding-bottom: 5rem;
}

.mirror-view-page__main {
  flex: 1;
  padding: var(--spacing-4) var(--spacing-6);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-4);
}

.mirror-view-page__loading {
  display: flex;
  justify-content: center;
  padding: var(--spacing-12);
}

.mirror-view-page__areas {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-3);
}

.mirror-view-page__edit-btn {
  display: block;
  text-align: center;
  padding: var(--spacing-3) var(--spacing-6);
  border: 1px solid rgba(232, 199, 126, 0.3);
  border-radius: var(--radius-full);
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  color: var(--color-accent-gold);
  text-decoration: none;
  letter-spacing: 0.05em;
  margin-top: var(--spacing-4);
}
</style>
