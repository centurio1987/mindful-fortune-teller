<template>
  <!-- P016: Fortune-based conversation (S-DF-2) -->
  <!-- Launched from P012 "이야기하기" — conversation type = fortune_based -->
  <div class="fortune-chat-page">
    <AppHeader :title="ko.soulmate.conversationTypes.fortune_based" />
    <main class="fortune-chat-page__main">
      <div ref="logRef" class="fortune-chat-page__log">
        <div
          v-for="msg in messages"
          :key="msg.id"
          class="fortune-chat-page__message"
          :class="`fortune-chat-page__message--${msg.role}`"
        >
          <p class="fortune-chat-page__bubble">{{ msg.content }}</p>
        </div>
        <div v-if="isLoading" class="fortune-chat-page__typing">
          <LoadingSpinner size="sm" />
        </div>
      </div>
      <form class="fortune-chat-page__input-area" @submit.prevent="send">
        <input
          v-model="inputText"
          class="fortune-chat-page__input"
          type="text"
          :placeholder="ko.soulmate.placeholder"
          :disabled="isLoading"
          autocomplete="off"
        />
        <button
          type="submit"
          class="fortune-chat-page__send"
          :disabled="!inputText.trim() || isLoading"
        >
          ★
        </button>
      </form>
    </main>
  </div>
</template>

<script setup lang="ts">
import { nextTick, onMounted, ref } from "vue";
import { useConversation } from "../../composables/useConversation";
import { useCurrentPartner } from "../../composables/useCurrentPartner";

const { loadPartner } = useCurrentPartner();
const { messages, isLoading, startConversation, loadMessages, sendMessage } = useConversation();

const inputText = ref("");
const logRef = ref<HTMLElement | null>(null);

onMounted(async () => {
  await loadPartner();
  await startConversation("fortune_based");
  await loadMessages();
});

async function send() {
  const content = inputText.value.trim();
  if (!content) return;
  inputText.value = "";
  await sendMessage(content);
  await nextTick();
  logRef.value?.scrollTo({ top: logRef.value.scrollHeight, behavior: "smooth" });
}
</script>

<style scoped>
.fortune-chat-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--color-bg-base);
}

.fortune-chat-page__main {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.fortune-chat-page__log {
  flex: 1;
  overflow-y: auto;
  padding: var(--spacing-4) var(--spacing-6);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-4);
}

.fortune-chat-page__message {
  max-width: 80%;
}

.fortune-chat-page__message--user {
  align-self: flex-end;
  text-align: right;
}

.fortune-chat-page__message--assistant {
  align-self: flex-start;
}

.fortune-chat-page__bubble {
  font-family: var(--font-family-display);
  line-height: var(--line-height-loose);
  margin: 0;
}

.fortune-chat-page__message--user .fortune-chat-page__bubble {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.fortune-chat-page__message--assistant .fortune-chat-page__bubble {
  font-size: var(--font-size-base);
  color: var(--color-text-primary);
}

.fortune-chat-page__typing {
  align-self: flex-start;
  padding: var(--spacing-2);
}

.fortune-chat-page__input-area {
  display: flex;
  align-items: center;
  gap: var(--spacing-2);
  padding: var(--spacing-3) var(--spacing-4);
  border-top: 1px solid rgba(232, 199, 126, 0.1);
  background: var(--color-bg-surface);
}

.fortune-chat-page__input {
  flex: 1;
  background: transparent;
  border: none;
  color: var(--color-text-primary);
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  outline: none;
}

.fortune-chat-page__input::placeholder {
  color: var(--color-text-muted);
}

.fortune-chat-page__send {
  background: none;
  border: none;
  color: var(--color-accent-gold);
  font-size: var(--font-size-lg);
  cursor: pointer;
  transition: opacity var(--transition-fast);
}

.fortune-chat-page__send:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}
</style>
