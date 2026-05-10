<template>
  <!-- P006: Mirror initial fill — 4 areas (S-JM-1, S-FC.4) -->
  <!-- ADR: "요즘" area not asked during onboarding (S-FC.4 specification) -->
  <!-- Each area can be skipped; preserved progress on exit -->
  <div class="mirror-init-page">
    <div
      v-for="area in onboardingAreas"
      :key="area"
      class="mirror-init-page__section"
    >
      <MirrorAreaCard
        :area="area"
        :tags="tagsByArea[area] ?? []"
        :editable="true"
        @edit="openEdit(area)"
      />
    </div>
    <div class="mirror-init-page__actions">
      <button type="button" class="mirror-init-page__skip" @click="skip">
        {{ ko.onboarding.mirrorInitSkip }}
      </button>
      <button type="button" class="mirror-init-page__continue" @click="proceed">
        {{ ko.common.confirm }}
      </button>
    </div>
    <!-- Inline tag input modal -->
    <Modal v-model="showEditModal" :title="editingAreaLabel ?? ''">
      <div class="mirror-init-page__tag-input">
        <input
          v-model="newTagContent"
          class="mirror-init-page__tag-field"
          type="text"
          :placeholder="ko.mirror.addTag"
          @compositionstart="isComposing = true"
          @compositionend="isComposing = false"
          @keydown.enter.prevent="addTag"
        />
        <button type="button" class="mirror-init-page__tag-add" @click="addTag">
          {{ ko.mirror.addTag }}
        </button>
      </div>
      <div class="mirror-init-page__existing-tags">
        <span
          v-for="tag in editingTags"
          :key="tag.id"
          class="mirror-init-page__tag"
        >
          {{ tag.content }}
          <button type="button" class="mirror-init-page__tag-del" @click="removeTag(tag.id)">×</button>
        </span>
      </div>
    </Modal>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { useRouter } from "vue-router";
import { apiFetch } from "../../api/client";
import * as userApi from "../../api/user.api";
import ko from "../../copy/ko";
import { useAuthStore } from "../../stores/auth";
import { useUserStore } from "../../stores/user";

type MirrorArea = "important_people" | "life_scene" | "compass" | "nowadays";
type OnboardingArea = "important_people" | "life_scene" | "compass";

interface Tag {
  id: string;
  content: string;
}

const router = useRouter();
const authStore = useAuthStore();
const userStore = useUserStore();

// S-JM-1: Only 4 areas during onboarding (no "요즘")
const onboardingAreas: OnboardingArea[] = ["important_people", "life_scene", "compass"];

const areaLabelMap: Record<OnboardingArea, string> = {
  important_people: ko.onboarding.mirrorInitArea.important_people,
  life_scene: ko.onboarding.mirrorInitArea.life_scene,
  compass: ko.onboarding.mirrorInitArea.compass,
};

const tagsByArea = ref<Partial<Record<MirrorArea, Tag[]>>>({});
const showEditModal = ref(false);
const editingArea = ref<OnboardingArea | null>(null);
const newTagContent = ref("");
const isComposing = ref(false);

const editingAreaLabel = computed(() =>
  editingArea.value ? areaLabelMap[editingArea.value] : null
);

const editingTags = computed<Tag[]>(() =>
  editingArea.value ? (tagsByArea.value[editingArea.value] ?? []) : []
);

function openEdit(area: OnboardingArea) {
  editingArea.value = area;
  newTagContent.value = "";
  showEditModal.value = true;
}

async function addTag() {
  if (isComposing.value) return;
  const content = newTagContent.value.trim();
  if (!content || !editingArea.value || !authStore.accessToken) return;
  try {
    const result = await apiFetch<{ tag: Tag }>("/mirror/tags", {
      method: "POST",
      body: JSON.stringify({ area: editingArea.value, content }),
      token: authStore.accessToken,
    });
    const area = editingArea.value;
    if (!tagsByArea.value[area]) tagsByArea.value[area] = [];
    const areaArr = tagsByArea.value[area];
    if (areaArr) areaArr.push(result.tag);
    newTagContent.value = "";
  } catch {
    // Stay on page
  }
}

async function removeTag(tagId: string) {
  if (!editingArea.value || !authStore.accessToken) return;
  try {
    await apiFetch(`/mirror/tags/${tagId}`, {
      method: "DELETE",
      token: authStore.accessToken,
    });
    const area = editingArea.value;
    tagsByArea.value[area] = (tagsByArea.value[area] ?? []).filter((t) => t.id !== tagId);
  } catch {
    // Stay on page
  }
}

function skip() {
  // S-FC.4: skip is allowed; preserve progress and advance
  void proceed();
}

async function proceed() {
  // S-FC §이탈·재개 (line 96): 거울 4영역에서 이탈 후 재진입 시 더 묻지 않고 메인 안착.
  // 페이지를 한 번 거쳤다(스킵 포함)는 사실을 서버에 마킹.
  if (authStore.accessToken) {
    try {
      const result = await userApi.markMirrorOnboardingVisited(authStore.accessToken);
      userStore.setMirrorOnboardingVisited(result.mirrorOnboardingVisited);
    } catch {
      // 마킹 실패해도 다음 단계로 진행 — 다음 진입에서 다시 시도되거나 이 화면이 다시 떠도 시나리오 정합
    }
  }
  await router.push("/onboarding/first-fortune");
}
</script>

<style scoped>
.mirror-init-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  padding: var(--spacing-8) var(--spacing-6);
  background: var(--color-bg-base);
  gap: var(--spacing-4);
}

.mirror-init-page__section {
  flex-shrink: 0;
}

.mirror-init-page__actions {
  display: flex;
  gap: var(--spacing-3);
  margin-top: auto;
  padding-top: var(--spacing-6);
}

.mirror-init-page__skip {
  flex: 1;
  padding: var(--spacing-3);
  background: transparent;
  border: 1px solid rgba(232, 199, 126, 0.2);
  border-radius: var(--radius-full);
  color: var(--color-text-muted);
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  cursor: pointer;
}

.mirror-init-page__continue {
  flex: 2;
  padding: var(--spacing-3);
  background: var(--color-accent-gold);
  border: none;
  border-radius: var(--radius-full);
  color: var(--color-bg-base);
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  cursor: pointer;
}

.mirror-init-page__tag-input {
  display: flex;
  gap: var(--spacing-2);
  margin-bottom: var(--spacing-4);
}

.mirror-init-page__tag-field {
  flex: 1;
  padding: var(--spacing-2) var(--spacing-3);
  background: var(--color-bg-elevated);
  border: 1px solid rgba(232, 199, 126, 0.15);
  border-radius: var(--radius-base);
  color: var(--color-text-primary);
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
}

.mirror-init-page__tag-add {
  padding: var(--spacing-2) var(--spacing-4);
  background: var(--color-accent-gold);
  border: none;
  border-radius: var(--radius-base);
  color: var(--color-bg-base);
  font-family: var(--font-family-display);
  font-size: var(--font-size-xs);
  cursor: pointer;
}

.mirror-init-page__existing-tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-2);
}

.mirror-init-page__tag {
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

.mirror-init-page__tag-del {
  background: none;
  border: none;
  color: var(--color-text-muted);
  cursor: pointer;
  font-size: 0.9em;
  padding: 0;
  line-height: 1;
}
</style>
