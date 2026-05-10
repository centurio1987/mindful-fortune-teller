<template>
  <!-- P005: Basic info collection (S-FC.4) -->
  <div class="basic-info-page">
    <header class="basic-info-page__header">
      <p class="basic-info-page__title">{{ ko.onboarding.basicInfoTitle }}</p>
    </header>
    <form class="basic-info-page__form" @submit.prevent="submit">
      <fieldset class="basic-info-page__fieldset">
        <label class="basic-info-page__label">{{ ko.onboarding.basicInfoName }}</label>
        <input
          v-model="form.name"
          class="basic-info-page__input"
          type="text"
          autocomplete="name"
          required
        />
      </fieldset>
      <fieldset class="basic-info-page__fieldset">
        <label class="basic-info-page__label">{{ ko.onboarding.basicInfoBirth }}</label>
        <div class="basic-info-page__row">
          <input
            v-model="form.birthDate"
            class="basic-info-page__input"
            type="date"
            required
          />
          <label class="basic-info-page__check-label">
            <input v-model="form.isLunar" type="checkbox" />
            {{ ko.onboarding.basicInfoLunar }}
          </label>
        </div>
      </fieldset>
      <fieldset class="basic-info-page__fieldset">
        <label class="basic-info-page__label">{{ ko.onboarding.basicInfoTime }}</label>
        <div class="basic-info-page__row">
          <input
            v-model="form.birthTime"
            class="basic-info-page__input"
            type="time"
            :disabled="timeUnknown"
          />
          <label class="basic-info-page__check-label">
            <input v-model="timeUnknown" type="checkbox" />
            {{ ko.onboarding.basicInfoTimeUnknown }}
          </label>
        </div>
      </fieldset>
      <fieldset class="basic-info-page__fieldset">
        <label class="basic-info-page__label">{{ ko.onboarding.basicInfoGender }}</label>
        <div class="basic-info-page__gender-choices">
          <button
            v-for="g in genderOptions"
            :key="g.value"
            type="button"
            class="basic-info-page__gender-btn"
            :class="{ 'basic-info-page__gender-btn--selected': form.gender === g.value }"
            @click="form.gender = g.value"
          >
            {{ g.label }}
          </button>
        </div>
      </fieldset>
      <div v-if="error" class="basic-info-page__error">{{ error }}</div>
      <button
        type="submit"
        class="basic-info-page__cta"
        :disabled="isLoading"
      >
        <LoadingSpinner v-if="isLoading" size="sm" />
        <span v-else>{{ ko.onboarding.basicInfoSubmit }}</span>
      </button>
    </form>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { useRouter } from "vue-router";
import { apiFetch } from "../../api/client";
import ko from "../../copy/ko";
import { useAuthStore } from "../../stores/auth";

const router = useRouter();
const authStore = useAuthStore();

const form = ref({
  name: "",
  birthDate: "",
  isLunar: false,
  birthTime: "",
  gender: "" as "male" | "female" | "other" | "",
});
const timeUnknown = ref(false);
const isLoading = ref(false);
const error = ref<string | null>(null);

const genderOptions = [
  { value: "female" as const, label: ko.onboarding.basicInfoGenderFemale },
  { value: "male" as const, label: ko.onboarding.basicInfoGenderMale },
  { value: "other" as const, label: ko.onboarding.basicInfoGenderOther },
];

async function submit() {
  if (!authStore.accessToken) return;
  isLoading.value = true;
  error.value = null;
  try {
    await apiFetch("/users/me/basic-info", {
      method: "POST",
      body: JSON.stringify({
        name: form.value.name,
        birthDate: form.value.birthDate,
        isLunar: form.value.isLunar,
        birthTime: timeUnknown.value ? null : form.value.birthTime || null,
        gender: form.value.gender || null,
      }),
      token: authStore.accessToken,
    });
    await router.push("/onboarding/mirror-init");
  } catch (e) {
    error.value = e instanceof Error ? e.message : ko.common.error;
  } finally {
    isLoading.value = false;
  }
}
</script>

<style scoped>
.basic-info-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  padding: var(--spacing-8) var(--spacing-6);
  background: var(--color-bg-base);
  gap: var(--spacing-6);
}

.basic-info-page__header {
  text-align: center;
}

.basic-info-page__title {
  font-family: var(--font-family-display);
  font-size: var(--font-size-base);
  color: var(--color-text-secondary);
  margin: 0;
  line-height: var(--line-height-loose);
}

.basic-info-page__form {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-6);
}

.basic-info-page__fieldset {
  border: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-2);
}

.basic-info-page__label {
  font-family: var(--font-family-display);
  font-size: var(--font-size-xs);
  color: var(--color-accent-gold);
  letter-spacing: 0.05em;
}

.basic-info-page__input {
  padding: var(--spacing-3) var(--spacing-4);
  background: var(--color-bg-surface);
  border: 1px solid rgba(232, 199, 126, 0.15);
  border-radius: var(--radius-base);
  color: var(--color-text-primary);
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  width: 100%;
  box-sizing: border-box;
}

.basic-info-page__input:focus {
  outline: none;
  border-color: var(--color-accent-gold);
}

.basic-info-page__input:disabled {
  opacity: 0.4;
}

.basic-info-page__row {
  display: flex;
  align-items: center;
  gap: var(--spacing-3);
}

.basic-info-page__check-label {
  display: flex;
  align-items: center;
  gap: var(--spacing-2);
  font-family: var(--font-family-display);
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  white-space: nowrap;
  cursor: pointer;
}

.basic-info-page__gender-choices {
  display: flex;
  gap: var(--spacing-3);
}

.basic-info-page__gender-btn {
  flex: 1;
  padding: var(--spacing-3);
  background: var(--color-bg-surface);
  border: 1px solid rgba(232, 199, 126, 0.1);
  border-radius: var(--radius-base);
  color: var(--color-text-secondary);
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  cursor: pointer;
  transition: border-color var(--transition-fast);
}

.basic-info-page__gender-btn--selected {
  border-color: var(--color-accent-gold);
  color: var(--color-text-primary);
}

.basic-info-page__error {
  font-family: var(--font-family-display);
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  text-align: center;
}

.basic-info-page__cta {
  padding: var(--spacing-4);
  background: var(--color-accent-gold);
  color: var(--color-bg-base);
  font-family: var(--font-family-display);
  font-size: var(--font-size-base);
  border: none;
  border-radius: var(--radius-full);
  cursor: pointer;
  margin-top: var(--spacing-4);
}

.basic-info-page__cta:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
</style>
