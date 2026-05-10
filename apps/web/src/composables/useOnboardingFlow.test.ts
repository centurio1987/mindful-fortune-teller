/**
 * useOnboardingFlow — onboarding step management
 * S-FC: sequential 8-step flow with resume support
 */
import { beforeEach, describe, expect, mock, test } from "bun:test";
import { createPinia, setActivePinia } from "pinia";

// Mock vue-router
const mockPush = mock(async (_path: string) => {});
mock.module("vue-router", () => ({
  useRouter: () => ({ push: mockPush }),
}));

import { useAuthStore } from "../stores/auth";
import { useUserStore } from "../stores/user";
import { useOnboardingFlow } from "./useOnboardingFlow";

describe("useOnboardingFlow", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    mockPush.mockClear();
  });

  test("currentStep defaults to 'splash' when no step in store", () => {
    const { currentStep } = useOnboardingFlow();
    expect(currentStep.value).toBe("splash");
  });

  test("currentStep maps 'basic_info' persisted step correctly", () => {
    const userStore = useUserStore();
    // Use direct assignment via profile (only valid persisted steps)
    userStore.$patch({ onboardingStep: "basic_info" });
    const { currentStep } = useOnboardingFlow();
    expect(currentStep.value).toBe("basic_info");
  });

  test("currentStep maps 'mirror' persisted step to 'mirror_init'", () => {
    const userStore = useUserStore();
    userStore.$patch({ onboardingStep: "mirror" });
    const { currentStep } = useOnboardingFlow();
    expect(currentStep.value).toBe("mirror_init");
  });

  test("isComplete is false when not at 'completed' step", () => {
    const { isComplete } = useOnboardingFlow();
    expect(isComplete.value).toBe(false);
  });

  test("isComplete is true when onboardingStep is 'completed'", () => {
    const userStore = useUserStore();
    userStore.$patch({ onboardingStep: "completed" });
    const { isComplete } = useOnboardingFlow();
    expect(isComplete.value).toBe(true);
  });

  test("resume navigates to splash when no token", async () => {
    const { resume } = useOnboardingFlow();
    await resume();
    expect(mockPush).toHaveBeenCalledWith("/splash");
  });

  test("resume navigates to current step route when authenticated", async () => {
    const auth = useAuthStore();
    auth.$patch({ accessToken: "test-token" });
    const userStore = useUserStore();
    userStore.$patch({ onboardingStep: "intimacy" });

    const { resume } = useOnboardingFlow();
    await resume();
    expect(mockPush).toHaveBeenCalledWith("/onboarding/intimacy");
  });

  test("advance navigates to basic-info route", async () => {
    const { advance } = useOnboardingFlow();
    await advance("basic_info");
    expect(mockPush).toHaveBeenCalledWith("/onboarding/basic-info");
  });

  test("advance to 'completed' navigates to /today", async () => {
    const { advance } = useOnboardingFlow();
    await advance("completed");
    expect(mockPush).toHaveBeenCalledWith("/today");
  });

  test("routeForStep returns correct route for each step", () => {
    const { routeForStep } = useOnboardingFlow();
    expect(routeForStep("splash")).toBe("/splash");
    expect(routeForStep("partner_select")).toBe("/onboarding/partner");
    expect(routeForStep("guide")).toBe("/onboarding/guide");
    expect(routeForStep("completed")).toBe("/today");
  });
});
