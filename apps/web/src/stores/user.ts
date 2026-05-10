import type { User } from "@wrtn/shared";
// stores/user.ts — user profile and onboarding state
import { defineStore } from "pinia";
import { ref } from "vue";

export const useUserStore = defineStore("user", () => {
  const profile = ref<User | null>(null);
  const onboardingStep = ref<User["onboardingStep"] | null>(null);
  const mirrorOnboardingVisited = ref<boolean>(false);

  function setProfile(user: User): void {
    profile.value = user;
    onboardingStep.value = user.onboardingStep;
    mirrorOnboardingVisited.value = user.mirrorOnboardingVisited ?? false;
  }

  function setOnboardingStep(step: User["onboardingStep"]): void {
    onboardingStep.value = step;
    if (profile.value) profile.value = { ...profile.value, onboardingStep: step };
  }

  function setMirrorOnboardingVisited(visited: boolean): void {
    mirrorOnboardingVisited.value = visited;
    if (profile.value)
      profile.value = { ...profile.value, mirrorOnboardingVisited: visited };
  }

  function clearProfile(): void {
    profile.value = null;
    onboardingStep.value = null;
    mirrorOnboardingVisited.value = false;
  }

  return {
    profile,
    onboardingStep,
    mirrorOnboardingVisited,
    setProfile,
    setOnboardingStep,
    setMirrorOnboardingVisited,
    clearProfile,
  };
});
