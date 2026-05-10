// composables/useConversation.ts — soulmate conversation (S-SM-1~5)
// Handles message sending, safety intercept, and mirror/scroll side-effects
import { computed, ref } from "vue";
import * as convApi from "../api/conversation.api";
import { useAuthStore } from "../stores/auth";
import { useConversationStore } from "../stores/conversation";
import { usePartnerStore } from "../stores/partner";
import { useSafetyIntercept } from "./useSafetyIntercept";

export function useConversation() {
  const convStore = useConversationStore();
  const authStore = useAuthStore();
  const partnerStore = usePartnerStore();
  const safety = useSafetyIntercept();

  const messages = computed(() => convStore.messages);
  const currentConversation = computed(() => convStore.currentConversation);
  const isLoading = ref(false);
  const error = ref<string | null>(null);

  /** Mirror/scroll suggestions surfaced from latest AI response */
  const mirrorSuggestion = ref<unknown>(null);
  const scrollSuggestion = ref<unknown>(null);

  async function startConversation(type = "daily_chat"): Promise<void> {
    const partnerId = partnerStore.selectedPartner?.id;
    if (!authStore.accessToken || !partnerId) return;
    isLoading.value = true;
    error.value = null;
    try {
      const conv = await convApi.createConversation(authStore.accessToken, {
        partnerId,
        conversationType: type,
      });
      convStore.setConversation(conv);
    } catch (e) {
      error.value = e instanceof Error ? e.message : "대화를 시작하지 못했어요";
    } finally {
      isLoading.value = false;
    }
  }

  async function loadMessages(): Promise<void> {
    const convId = convStore.currentConversation?.id;
    if (!authStore.accessToken || !convId) return;
    try {
      const data = await convApi.getMessages(authStore.accessToken, convId);
      convStore.setMessages(data.messages);
    } catch {
      // Non-critical
    }
  }

  async function sendMessage(content: string): Promise<void> {
    const convId = convStore.currentConversation?.id;
    if (!authStore.accessToken || !convId || !content.trim()) return;
    isLoading.value = true;
    error.value = null;

    // Optimistically add user message
    const optimisticId = `temp-${Date.now()}`;
    const optimisticMsg = {
      id: optimisticId,
      conversationId: convId,
      role: "user" as const,
      content,
      isMemoryQuote: false,
      quotedMemoryId: null,
      linkedFortuneId: null,
      sentAt: new Date().toISOString(),
    };
    convStore.addMessage(optimisticMsg as unknown as Parameters<typeof convStore.addMessage>[0]);

    try {
      const response = await convApi.sendMessage(authStore.accessToken, convId, content);

      // data-flow.md §2 alt block: safety intercept takes priority over all side-effects
      const isIntercepted = safety.check({
        message: response.aiMessage as { content: string } | undefined,
        safetyConcern: response.safetyConcern,
        mirrorSuggestion: response.mirrorSuggestion,
        scrollSuggestion: response.scrollSuggestion,
      });

      // Replace optimistic placeholder with the server-confirmed user message
      // so subsequent renders use the canonical id.
      const idx = convStore.messages.findIndex((m) => m.id === optimisticId);
      if (idx >= 0 && response.userMessage) {
        convStore.messages.splice(
          idx,
          1,
          response.userMessage as Parameters<typeof convStore.addMessage>[0]
        );
      }

      // Only process AI message and suggestions if NOT intercepted
      // (data-flow.md §2 alt block constraint).
      if (!isIntercepted && response.aiMessage) {
        convStore.addMessage(response.aiMessage as Parameters<typeof convStore.addMessage>[0]);
        if (response.mirrorSuggestion) {
          mirrorSuggestion.value = response.mirrorSuggestion;
        }
        if (response.scrollSuggestion) {
          scrollSuggestion.value = response.scrollSuggestion;
        }
      }
    } catch (e) {
      error.value = e instanceof Error ? e.message : "메시지를 보내지 못했어요";
    } finally {
      isLoading.value = false;
    }
  }

  return {
    messages,
    currentConversation,
    mirrorSuggestion,
    scrollSuggestion,
    isLoading,
    error,
    startConversation,
    loadMessages,
    sendMessage,
  };
}
