import type { Conversation, Message } from "@wrtn/shared";
// stores/conversation.ts — conversation session and messages state
import { defineStore } from "pinia";
import { ref } from "vue";

export const useConversationStore = defineStore("conversation", () => {
  const currentConversation = ref<Conversation | null>(null);
  const messages = ref<Message[]>([]);
  const isLoading = ref(false);

  function setConversation(conv: Conversation) {
    // TODO: implement
    currentConversation.value = conv;
    messages.value = [];
  }

  function addMessage(msg: Message) {
    messages.value.push(msg);
  }

  function setMessages(msgs: Message[]) {
    messages.value = msgs;
  }

  function setLoading(val: boolean) {
    isLoading.value = val;
  }

  return {
    currentConversation,
    messages,
    isLoading,
    setConversation,
    addMessage,
    setMessages,
    setLoading,
  };
});
