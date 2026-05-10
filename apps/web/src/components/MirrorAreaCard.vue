<template>
  <!-- Mirror 5-area card (P006, P023, P024) -->
  <!-- Filled areas are "또렷", empty areas are "흐릿" per design-concept §7.1 두루마리형 metaphor -->
  <div
    class="mirror-area-card"
    :class="{
      'mirror-area-card--filled': hasTags,
      'mirror-area-card--editable': editable,
    }"
    @click="editable && emit('edit')"
  >
    <header class="mirror-area-card__header">
      <h3 class="mirror-area-card__title">{{ areaLabel }}</h3>
      <button
        v-if="editable"
        type="button"
        class="mirror-area-card__edit-btn"
        :aria-label="`${areaLabel} 편집`"
        @click.stop="emit('edit')"
      >
        ✎
      </button>
    </header>
    <div v-if="hasTags" class="mirror-area-card__tags">
      <span
        v-for="tag in tags"
        :key="tag.id"
        class="mirror-area-card__tag"
      >
        {{ tag.content }}
      </span>
    </div>
    <p v-else class="mirror-area-card__empty">{{ ko.mirror.empty }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";

type MirrorArea = "important_people" | "life_scene" | "compass" | "nowadays";

interface MirrorTag {
  id: string;
  content: string;
}

const areaLabelMap: Record<MirrorArea, string> = {
  important_people: "소중한 사람들",
  life_scene: "인생의 장면",
  compass: "마음의 나침반",
  nowadays: "요즘",
};

const props = withDefaults(
  defineProps<{
    area: MirrorArea;
    tags?: MirrorTag[];
    editable?: boolean;
  }>(),
  {
    tags: () => [],
    editable: false,
  }
);

const emit = defineEmits<{
  edit: [];
}>();

const areaLabel = computed(() => areaLabelMap[props.area]);
const hasTags = computed(() => props.tags.length > 0);
</script>

<style scoped>
.mirror-area-card {
  padding: var(--spacing-5);
  background: var(--color-bg-surface);
  border: 1px solid rgba(232, 199, 126, 0.08);
  border-radius: var(--radius-base);
  transition:
    border-color var(--transition-base),
    opacity var(--transition-slow);
}

/* 흐릿 (empty) state — Whisper standard per design-concept §4.2 (80% opacity) */
.mirror-area-card:not(.mirror-area-card--filled) {
  opacity: 0.85;
}

/* 또렷 (filled) state */
.mirror-area-card--filled {
  border-color: rgba(232, 199, 126, 0.2);
  opacity: 1;
}

.mirror-area-card--editable {
  cursor: pointer;
}

.mirror-area-card--editable:hover {
  border-color: rgba(232, 199, 126, 0.3);
}

.mirror-area-card__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--spacing-3);
}

.mirror-area-card__title {
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  color: var(--color-accent-gold);
  font-weight: var(--font-weight-normal);
  letter-spacing: 0.08em;
  margin: 0;
}

.mirror-area-card__edit-btn {
  background: none;
  border: none;
  color: var(--color-text-muted);
  cursor: pointer;
  font-size: var(--font-size-sm);
  padding: var(--spacing-1);
  transition: color var(--transition-fast);
}

.mirror-area-card__edit-btn:hover {
  color: var(--color-accent-gold);
}

.mirror-area-card__tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-2);
}

.mirror-area-card__tag {
  font-family: var(--font-family-display);
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
  background: var(--color-bg-elevated);
  padding: 0.2em 0.6em;
  border-radius: var(--radius-sm);
  border: 1px solid rgba(232, 199, 126, 0.1);
}

.mirror-area-card__empty {
  font-family: var(--font-family-display);
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
  margin: 0;
  font-style: italic;
}
</style>
