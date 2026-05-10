import type { Conversation, Message } from "@wrtn/shared";
// api/conversation.api.ts — conversation endpoints
import { apiFetch } from "./client";

export async function createConversation(
  token: string,
  data: { partnerId: string; conversationType: string }
) {
  // TODO: implement
  return apiFetch<Conversation>("/conversations", {
    method: "POST",
    body: JSON.stringify(data),
    token,
  });
}

export async function getMessages(token: string, conversationId: string) {
  // TODO: implement
  return apiFetch<{ messages: Message[] }>(`/conversations/${conversationId}/messages`, { token });
}

export async function sendMessage(token: string, conversationId: string, content: string) {
  // Response shape per design/api-spec.md POST /conversations/:id/messages.
  return apiFetch<{
    userMessage: Message;
    aiMessage: Message;
    conversationTypeUpdated: string | null;
    mirrorSuggestion: unknown;
    scrollSuggestion: unknown;
    safetyConcern: boolean;
  }>(`/conversations/${conversationId}/messages`, {
    method: "POST",
    body: JSON.stringify({ content }),
    token,
  });
}
