/**
 * useSafetyIntercept — crisis signal gating
 * data-flow.md §2 alt block: on safetyTriggered=true, navigate to P017 and return true
 * CRITICAL: no side-effects (mirror/scroll) when crisis detected
 */
import { beforeEach, describe, expect, mock, test } from "bun:test";

// Mock vue-router before importing the composable
const mockPush = mock(async (_path: string) => {});
mock.module("vue-router", () => ({
  useRouter: () => ({ push: mockPush }),
}));

import { useSafetyIntercept } from "./useSafetyIntercept";

describe("useSafetyIntercept", () => {
  beforeEach(() => {
    mockPush.mockClear();
  });

  test("returns false and does not navigate when safetyTriggered is falsy", () => {
    const { check, intercepted } = useSafetyIntercept();
    const result = check({ message: { content: "Hello" } });
    expect(result).toBe(false);
    expect(intercepted.value).toBe(false);
    expect(mockPush).not.toHaveBeenCalled();
  });

  test("returns true and navigates to P017 when safetyTriggered is true", () => {
    const { check, intercepted } = useSafetyIntercept();
    const result = check({
      message: { content: "힘들어요" },
      safetyTriggered: true,
    });
    expect(result).toBe(true);
    expect(intercepted.value).toBe(true);
    expect(mockPush).toHaveBeenCalledWith("/soulmate/safety");
  });

  test("reset clears intercepted flag", () => {
    const { check, intercepted, reset } = useSafetyIntercept();
    check({ message: { content: "" }, safetyTriggered: true });
    expect(intercepted.value).toBe(true);
    reset();
    expect(intercepted.value).toBe(false);
  });

  test("mirrorSuggestion and scrollSuggestion are ignored when safety triggers — callers must check return value", () => {
    // This test documents the contract: when check() returns true,
    // callers MUST NOT process mirrorSuggestion or scrollSuggestion.
    const { check } = useSafetyIntercept();
    let mirrorProcessed = false;
    let scrollProcessed = false;

    const response = {
      message: { content: "도움이 필요해요" },
      safetyTriggered: true,
      mirrorSuggestion: { area: "nowadays", content: "위기" },
      scrollSuggestion: { trigger: true },
    };

    const intercepted = check(response);

    if (!intercepted) {
      // Only process suggestions if NOT intercepted
      if (response.mirrorSuggestion) mirrorProcessed = true;
      if (response.scrollSuggestion) scrollProcessed = true;
    }

    expect(mirrorProcessed).toBe(false);
    expect(scrollProcessed).toBe(false);
  });
});
