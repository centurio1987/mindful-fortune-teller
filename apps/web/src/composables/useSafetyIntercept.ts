// composables/useSafetyIntercept.ts — crisis signal interceptor
// data-flow.md §2 alt block: on crisis signal, route to P017 (safety page)
// CRITICAL: no side-effects (no mirror/scroll writes) when crisis signal detected
import { ref } from "vue";
import { useRouter } from "vue-router";

export interface ConversationResponse {
  message: { content: string };
  safetyTriggered?: boolean;
  mirrorSuggestion?: unknown;
  scrollSuggestion?: unknown;
}

export function useSafetyIntercept() {
  const router = useRouter();
  const intercepted = ref(false);

  /**
   * Inspects a conversation response for safety signals.
   * If safetyTriggered is true: navigates to P017 and returns true.
   * In that case callers MUST NOT process mirrorSuggestion or scrollSuggestion.
   *
   * ADR: data-flow.md §2 alt block — crisis signal stops all side-effects.
   * No automatic mirror/scroll writes occur in safety mode.
   */
  function check(response: ConversationResponse): boolean {
    if (response.safetyTriggered) {
      intercepted.value = true;
      // Navigate to safety page (P017) — async, non-blocking
      void router.push("/soulmate/safety");
      return true;
    }
    return false;
  }

  function reset(): void {
    intercepted.value = false;
  }

  return {
    intercepted,
    check,
    reset,
  };
}
