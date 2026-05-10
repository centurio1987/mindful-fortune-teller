import type { User } from "@wrtn/shared";
// stores/user.ts — user profile and onboarding state
import { defineStore } from "pinia";
import { ref } from "vue";

export const useUserStore = defineStore("user", () => {
  const profile = ref<User | null>(null);
  const onboardingStep = ref<User["onboardingStep"] | null>(null);

  function setProfile(user: User): void {
    profile.value = user;
    onboardingStep.value = user.onboardingStep;
  }

  function clearProfile(): void {
    profile.value = null;
    onboardingStep.value = null;
  }

  return { profile, onboardingStep, setProfile, clearProfile };
});
