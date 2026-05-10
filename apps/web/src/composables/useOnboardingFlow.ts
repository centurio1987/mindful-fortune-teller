// composables/useOnboardingFlow.ts — onboarding step management (S-FC)
// S-FC: sequential 8-step flow with exit/resume support
// ADR: step names align with User.onboardingStep in shared types.
//      UI-only steps (splash, greeting, etc.) are local navigation only.
import { computed, ref } from "vue";
import { useRouter } from "vue-router";
import { useAuthStore } from "../stores/auth";
import { useUserStore } from "../stores/user";

/** Persisted onboarding steps (stored in DB via User.onboardingStep) */
export type PersistedStep = "partner_select" | "intimacy" | "basic_info" | "mirror" | "completed";

/** Full UI step set including local-only steps */
export type OnboardingStep =
  | "splash"
  | "partner_select"
  | "intimacy"
  | "greeting"
  | "basic_info"
  | "mirror_init"
  | "first_fortune"
  | "scroll_intro"
  | "guide"
  | "completed";

const STEP_ROUTES: Record<OnboardingStep, string> = {
  splash: "/splash",
  partner_select: "/onboarding/partner",
  intimacy: "/onboarding/intimacy",
  greeting: "/onboarding/greeting",
  basic_info: "/onboarding/basic-info",
  mirror_init: "/onboarding/mirror-init",
  first_fortune: "/onboarding/first-fortune",
  scroll_intro: "/onboarding/scroll-intro",
  guide: "/onboarding/guide",
  completed: "/today",
};

export function useOnboardingFlow() {
  const router = useRouter();
  const userStore = useUserStore();
  const authStore = useAuthStore();

  const isLoading = ref(false);
  const error = ref<string | null>(null);

  /** Resume from last saved step (exit/resume — S-FC.조건).
   *  S-FC §이탈·재개 정책 (line 96): 거울 4영역에서 이탈한 경우 → 다음 진입 시
   *  더 묻지 않고 메인 화면으로 안착. mirrorOnboardingVisited 플래그가 분기 신호. */
  const currentStep = computed<OnboardingStep>(() => {
    const step = userStore.onboardingStep as PersistedStep | null;
    if (!step) return "splash";
    if (step === "completed") return "completed";
    if (step === "mirror") {
      // 거울 단계를 한 번 거쳤다면 메인으로 안착시키고 묻지 않는다.
      return userStore.mirrorOnboardingVisited ? "completed" : "mirror_init";
    }
    return step as OnboardingStep;
  });

  const isComplete = computed(() => currentStep.value === "completed");

  function routeForStep(step: OnboardingStep): string {
    return STEP_ROUTES[step];
  }

  /** Navigate to the current step's route */
  async function resume() {
    if (!authStore.accessToken) {
      await router.push("/splash");
      return;
    }
    const route = routeForStep(currentStep.value);
    await router.push(route);
  }

  /** Advance to next step */
  async function advance(nextStep: OnboardingStep) {
    // Update local store optimistically; server update happens in each page
    const route = routeForStep(nextStep);
    await router.push(route);
  }

  return {
    currentStep,
    isComplete,
    isLoading,
    error,
    resume,
    advance,
    routeForStep,
  };
}
