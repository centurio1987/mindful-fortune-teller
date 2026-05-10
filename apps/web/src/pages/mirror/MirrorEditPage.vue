<template>
  <!-- P024: Mirror edit — add/remove tags per area (S-JM-7) -->
  <!-- ADR: life_scene and compass have priority placement (S-JM-7 DoD) -->
  <div class="mirror-edit-page">
    <AppHeader :title="ko.mirror.edit">
      <template #left>
        <button type="button" class="mirror-edit-page__back" @click="router.back()">‹</button>
      </template>
    </AppHeader>
    <main class="mirror-edit-page__main">
      <!-- Priority areas first: life_scene, compass -->
      <div class="mirror-edit-page__section">
        <MirrorAreaCard
          area="life_scene"
          :tags="tagsByArea.life_scene ?? []"
          :editable="true"
          @edit="openEdit('life_scene')"
        />
      </div>
      <div class="mirror-edit-page__section">
        <MirrorAreaCard
          area="compass"
          :tags="tagsByArea.compass ?? []"
          :editable="true"
          @edit="openEdit('compass')"
        />
      </div>
      <!-- Other areas -->
      <div v-for="area in otherAreas" :key="area" class="mirror-edit-page__section">
        <MirrorAreaCard
          :area="area"
          :tags="tagsByArea[area] ?? []"
          :editable="true"
          @edit="openEdit(area)"
        />
      </div>
    </main>
    <!-- Inline edit modal -->
    <Modal v-model="showModal" :title="editingAreaLabel ?? ''">
      <div class="mirror-edit-page__tag-input">
        <input
          v-model="newTagContent"
          class="mirror-edit-page__tag-field"
          type="text"
          :placeholder="ko.mirror.addTag"
          @keydown.enter.prevent="addTag"
        />
        <button type="button" class="mirror-edit-page__tag-add" @click="addTag">
          {{ ko.mirror.addTag }}
        </button>
      </div>
      <div class="mirror-edit-page__tag-list">
        <span
          v-for="tag in editingTags"
          :key="tag.id"
          class="mirror-edit-page__tag"
        >
          {{ tag.content }}
          <button type="button" class="mirror-edit-page__tag-del" @click="removeTag(tag.id)">×</button>
        </span>
      </div>
    </Modal>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { apiFetch } from "../../api/client";
import { useMirror } from "../../composables/useMirror";
import ko from "../../copy/ko";
import { useAuthStore } from "../../stores/auth";

const router = useRouter();

type MirrorArea = "important_people" | "life_scene" | "compass" | "nowadays";

const areaLabelMap: Record<MirrorArea, string> = {
  important_people: ko.mirror.areas.important_people,
  life_scene: ko.mirror.areas.life_scene,
  compass: ko.mirror.areas.compass,
  nowadays: ko.mirror.areas.nowadays,
};

const { mirror, loadMirror } = useMirror();
const authStore = useAuthStore();

const otherAreas: MirrorArea[] = ["important_people", "nowadays"];
const showModal = ref(false);
const editingArea = ref<MirrorArea | null>(null);
const newTagContent = ref("");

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

const editingAreaLabel = computed(() =>
  editingArea.value ? areaLabelMap[editingArea.value] : null
);

const editingTags = computed<{ id: string; content: string }[]>(() =>
  editingArea.value ? (tagsByArea.value[editingArea.value] ?? []) : []
);

onMounted(() => loadMirror());

function openEdit(area: MirrorArea) {
  editingArea.value = area;
  newTagContent.value = "";
  showModal.value = true;
}

async function addTag() {
  const content = newTagContent.value.trim();
  if (!content || !editingArea.value || !authStore.accessToken) return;
  try {
    await apiFetch("/mirror/tags", {
      method: "POST",
      body: JSON.stringify({ area: editingArea.value, content }),
      token: authStore.accessToken,
    });
    newTagContent.value = "";
    await loadMirror();
  } catch {
    // Stay on page
  }
}

async function removeTag(tagId: string) {
  if (!authStore.accessToken) return;
  try {
    await apiFetch(`/mirror/tags/${tagId}`, {
      method: "DELETE",
      token: authStore.accessToken,
    });
    await loadMirror();
  } catch {
    // Stay on page
  }
}
</script>

<style scoped>
.mirror-edit-page__back {
  background: none;
  border: none;
  color: var(--color-text-secondary);
  font-size: var(--font-size-xl);
  cursor: pointer;
  padding: 0 var(--spacing-2);
  line-height: 1;
  transition: color var(--transition-fast);
}

.mirror-edit-page__back:hover {
  color: var(--color-accent-gold);
}

.mirror-edit-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--color-bg-base);
}

.mirror-edit-page__main {
  flex: 1;
  padding: var(--spacing-4) var(--spacing-6);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-3);
}

.mirror-edit-page__section {
  flex-shrink: 0;
}

.mirror-edit-page__tag-input {
  display: flex;
  gap: var(--spacing-2);
  margin-bottom: var(--spacing-4);
}

.mirror-edit-page__tag-field {
  flex: 1;
  padding: var(--spacing-2) var(--spacing-3);
  background: var(--color-bg-elevated);
  border: 1px solid rgba(232, 199, 126, 0.15);
  border-radius: var(--radius-base);
  color: var(--color-text-primary);
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
}

.mirror-edit-page__tag-add {
  padding: var(--spacing-2) var(--spacing-4);
  background: var(--color-accent-gold);
  border: none;
  border-radius: var(--radius-base);
  color: var(--color-bg-base);
  font-family: var(--font-family-display);
  font-size: var(--font-size-xs);
  cursor: pointer;
}

.mirror-edit-page__tag-list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-2);
}

.mirror-edit-page__tag {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-1);
  padding: 0.2em 0.5em;
  background: var(--color-bg-elevated);
  border: 1px solid rgba(232, 199, 126, 0.1);
  border-radius: var(--radius-sm);
  font-family: var(--font-family-display);
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
}

.mirror-edit-page__tag-del {
  background: none;
  border: none;
  color: var(--color-text-muted);
  cursor: pointer;
  font-size: 0.9em;
  padding: 0;
}
</style>
