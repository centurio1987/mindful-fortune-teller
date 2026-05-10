<template>
  <!-- P031: Basic info edit (name, birth, gender) -->
  <div class="basic-info-edit-page">
    <AppHeader :title="ko.settings.basicInfo" back-to="/settings" />
    <main class="basic-info-edit-page__main">
      <div v-if="isLoading" class="basic-info-edit-page__loading">
        <LoadingSpinner size="md" />
      </div>
      <form v-else class="basic-info-edit-page__form" @submit.prevent="save">
        <label class="basic-info-edit-page__field">
          <span class="basic-info-edit-page__field-label">{{ ko.onboarding.basicInfoName }}</span>
          <input
            v-model="form.name"
            type="text"
            class="basic-info-edit-page__input"
          />
        </label>
        <label class="basic-info-edit-page__field">
          <span class="basic-info-edit-page__field-label">{{ ko.onboarding.basicInfoBirth }}</span>
          <input
            v-model="form.birthDate"
            type="date"
            class="basic-info-edit-page__input"
          />
        </label>
        <label class="basic-info-edit-page__field basic-info-edit-page__field--inline">
          <span class="basic-info-edit-page__field-label">{{ ko.onboarding.basicInfoLunar }}</span>
          <input
            v-model="form.isLunar"
            type="checkbox"
            class="basic-info-edit-page__checkbox"
          />
        </label>
        <label class="basic-info-edit-page__field">
          <span class="basic-info-edit-page__field-label">{{ ko.onboarding.basicInfoTime }}</span>
          <input
            v-model="form.birthTime"
            type="time"
            class="basic-info-edit-page__input"
            :placeholder="ko.onboarding.basicInfoTimeUnknown"
          />
        </label>
        <div class="basic-info-edit-page__field">
          <span class="basic-info-edit-page__field-label">{{ ko.onboarding.basicInfoGender }}</span>
          <div class="basic-info-edit-page__radio-group">
            <label class="basic-info-edit-page__radio">
              <input v-model="form.gender" type="radio" value="female" />
              <span>{{ ko.onboarding.basicInfoGenderFemale }}</span>
            </label>
            <label class="basic-info-edit-page__radio">
              <input v-model="form.gender" type="radio" value="male" />
              <span>{{ ko.onboarding.basicInfoGenderMale }}</span>
            </label>
            <label class="basic-info-edit-page__radio">
              <input v-model="form.gender" type="radio" value="other" />
              <span>{{ ko.onboarding.basicInfoGenderOther }}</span>
            </label>
          </div>
        </div>
        <button
          type="submit"
          class="basic-info-edit-page__submit"
          :disabled="isSaving"
        >
          {{ isSaving ? ko.common.loading : ko.common.save }}
        </button>
        <p v-if="error" class="basic-info-edit-page__error">{{ error }}</p>
      </form>
    </main>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from "vue";
import { useRouter } from "vue-router";
import { apiFetch } from "../../api/client";
import ko from "../../copy/ko";
import { useAuthStore } from "../../stores/auth";

const router = useRouter();
const authStore = useAuthStore();
const isLoading = ref(true);
const isSaving = ref(false);
const error = ref<string | null>(null);

const form = reactive({
  name: "",
  birthDate: "",
  birthTime: "",
  isLunar: false,
  gender: "female" as "male" | "female" | "other",
});

onMounted(async () => {
  if (!authStore.accessToken) return;
  try {
    const data = await apiFetch<{
      name?: string;
      birthDate?: string;
      birthTime?: string;
      isLunar?: boolean;
      gender?: "male" | "female" | "other";
    }>("/users/me", { token: authStore.accessToken });
    form.name = data.name ?? "";
    form.birthDate = data.birthDate ?? "";
    form.birthTime = data.birthTime ?? "";
    form.isLunar = data.isLunar ?? false;
    form.gender = data.gender ?? "female";
  } catch {
    // Use defaults
  } finally {
    isLoading.value = false;
  }
});

async function save() {
  if (!authStore.accessToken) return;
  isSaving.value = true;
  error.value = null;
  try {
    await apiFetch("/users/me/basic-info", {
      method: "POST",
      body: JSON.stringify({ ...form }),
      token: authStore.accessToken,
    });
    router.push("/settings");
  } catch (e) {
    error.value = e instanceof Error ? e.message : ko.common.error;
  } finally {
    isSaving.value = false;
  }
}
</script>

<style scoped>
.basic-info-edit-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--color-bg-base);
}

.basic-info-edit-page__main {
  flex: 1;
  padding: var(--spacing-4) var(--spacing-6);
}

.basic-info-edit-page__loading {
  display: flex;
  justify-content: center;
  padding: var(--spacing-12);
}

.basic-info-edit-page__form {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-5);
}

.basic-info-edit-page__field {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-2);
}

.basic-info-edit-page__field--inline {
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
}

.basic-info-edit-page__field-label {
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.basic-info-edit-page__input {
  padding: var(--spacing-3) var(--spacing-4);
  background: var(--color-bg-surface);
  border: 1px solid rgba(232, 199, 126, 0.15);
  border-radius: var(--radius-base);
  color: var(--color-text-primary);
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
}

.basic-info-edit-page__checkbox {
  width: 1.25rem;
  height: 1.25rem;
  accent-color: var(--color-accent-gold);
  cursor: pointer;
}

.basic-info-edit-page__radio-group {
  display: flex;
  gap: var(--spacing-4);
}

.basic-info-edit-page__radio {
  display: flex;
  align-items: center;
  gap: var(--spacing-2);
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  color: var(--color-text-primary);
  cursor: pointer;
}

.basic-info-edit-page__submit {
  margin-top: var(--spacing-4);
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
  -webkit-appearance: none;
  appearance: none;
  outline: none;
  -webkit-tap-highlight-color: transparent;
}

.basic-info-edit-page__submit:active {
  opacity: 0.8;
}

.basic-info-edit-page__submit:disabled {
  opacity: 0.5;
  cursor: default;
}

.basic-info-edit-page__error {
  font-family: var(--font-family-display);
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  text-align: center;
  margin: 0;
}
</style>
