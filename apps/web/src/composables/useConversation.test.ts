/**
 * useConversation — soulmate conversation composable
 * S-SM-1~5: message sending, safety intercept, mirror/scroll suggestions
 */
import { beforeEach, describe, expect, mock, test } from "bun:test";
import { createPinia, setActivePinia } from "pinia";

// Mock vue-router
const mockPush = mock(async (_path: string) => {});
mock.module("vue-router", () => ({
  useRouter: () => ({ push: mockPush }),
}));

// Mock conversation API
const mockCreateConversation = mock(async () => ({
  id: "conv-1",
  conversationType: "daily_chat",
}));
const mockGetMessages = mock(async () => ({ messages: [] }));
const mockSendMessage = mock(async (_token: string, _convId: string, _content: string) => ({
  userMessage: {
    id: "msg-1",
    conversationId: "conv-1",
    role: "user",
    content: "사용자",
    isMemoryQuote: false,
    quotedMemoryId: null,
    sentAt: "2026-05-10T00:00:00Z",
  },
  aiMessage: {
    id: "msg-2",
    conversationId: "conv-1",
    role: "ai",
    content: "안녕하세요",
    isMemoryQuote: false,
    quotedMemoryId: null,
    sentAt: "2026-05-10T00:00:00Z",
  },
  conversationTypeUpdated: null,
  safetyConcern: false,
  mirrorSuggestion: null,
  scrollSuggestion: null,
}));

mock.module("../api/conversation.api", () => ({
  createConversation: mockCreateConversation,
  getMessages: mockGetMessages,
  sendMessage: mockSendMessage,
}));

import { useAuthStore } from "../stores/auth";
import { useConversationStore } from "../stores/conversation";
import { usePartnerStore } from "../stores/partner";
import { useConversation } from "./useConversation";

describe("useConversation", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    mockPush.mockClear();
    mockCreateConversation.mockClear();
    mockSendMessage.mockClear();
  });

  function setupAuth() {
    const auth = useAuthStore();
    auth.$patch({ accessToken: "test-token" });
    const partnerStore = usePartnerStore();
    partnerStore.$patch({ selectedPartner: { id: "partner-1", name: "루나" } });
    return auth;
  }

  test("startConversation sets currentConversation in store", async () => {
    setupAuth();
    const { startConversation, currentConversation } = useConversation();
    await startConversation("daily_chat");
    expect(mockCreateConversation).toHaveBeenCalledTimes(1);
    expect(currentConversation.value?.id).toBe("conv-1");
  });

  test("sendMessage adds user message optimistically before API call", async () => {
    setupAuth();
    const convStore = useConversationStore();
    convStore.$patch({ currentConversation: { id: "conv-1" } });

    const { sendMessage, messages } = useConversation();
    const sendPromise = sendMessage("안녕하세요");
    // Optimistic message should be added immediately (before await resolves)
    expect(messages.value.length).toBeGreaterThan(0);
    await sendPromise;
  });

  test("sendMessage resolves mirrorSuggestion when no safety triggered", async () => {
    setupAuth();
    const convStore = useConversationStore();
    convStore.$patch({ currentConversation: { id: "conv-1" } });

    mockSendMessage.mockResolvedValueOnce({
      userMessage: {
        id: "msg-1",
        conversationId: "conv-1",
        role: "user",
        content: "사용자",
        isMemoryQuote: false,
        quotedMemoryId: null,
        sentAt: "2026-05-10T00:00:00Z",
      },
      aiMessage: {
        id: "msg-2",
        conversationId: "conv-1",
        role: "ai",
        content: "좋아요",
        isMemoryQuote: false,
        quotedMemoryId: null,
        sentAt: "2026-05-10T00:00:00Z",
      },
      conversationTypeUpdated: null,
      safetyConcern: false,
      mirrorSuggestion: { area: "nowadays", content: "행복" } as unknown as null,
      scrollSuggestion: null,
    });

    const { sendMessage, mirrorSuggestion } = useConversation();
    await sendMessage("안녕하세요");
    expect(mirrorSuggestion.value).toEqual({ area: "nowadays", content: "행복" });
  });

  test("safety triggered: navigates to P017 and blocks mirror/scroll suggestions", async () => {
    setupAuth();
    const convStore = useConversationStore();
    convStore.$patch({ currentConversation: { id: "conv-1" } });

    mockSendMessage.mockResolvedValueOnce({
      userMessage: {
        id: "msg-1",
        conversationId: "conv-1",
        role: "user",
        content: "사용자",
        isMemoryQuote: false,
        quotedMemoryId: null,
        sentAt: "2026-05-10T00:00:00Z",
      },
      aiMessage: {
        id: "msg-2",
        conversationId: "conv-1",
        role: "ai",
        content: "힘들어요",
        isMemoryQuote: false,
        quotedMemoryId: null,
        sentAt: "2026-05-10T00:00:00Z",
      },
      conversationTypeUpdated: null,
      safetyConcern: true,
      mirrorSuggestion: { area: "nowadays", content: "위기" } as unknown as null,
      scrollSuggestion: { trigger: true } as unknown as null,
    });

    const { sendMessage, mirrorSuggestion, scrollSuggestion } = useConversation();
    await sendMessage("많이 힘들어요");
    // Safety triggered → navigate to P017
    expect(mockPush).toHaveBeenCalledWith("/soulmate/safety");
    // Suggestions must NOT be surfaced when safety intercepted
    expect(mirrorSuggestion.value).toBeNull();
    expect(scrollSuggestion.value).toBeNull();
  });

  test("isLoading resets to false after sendMessage completes", async () => {
    setupAuth();
    const convStore = useConversationStore();
    convStore.$patch({ currentConversation: { id: "conv-1" } });

    const { sendMessage, isLoading } = useConversation();
    await sendMessage("테스트");
    expect(isLoading.value).toBe(false);
  });

  test("sendMessage without token does nothing", async () => {
    // No auth setup
    const convStore = useConversationStore();
    convStore.$patch({ currentConversation: { id: "conv-1" } });

    const { sendMessage } = useConversation();
    await sendMessage("test");
    expect(mockSendMessage).not.toHaveBeenCalled();
  });
});
