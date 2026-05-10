<template>
  <!-- P015: Soulmate chat (S-SM-1~5) -->
  <div class="soulmate-page">
    <!-- Partner background -->
    <PartnerAvatarBackground
      class="soulmate-page__avatar"
      :partner-id="partnerId"
      :partner-name="partnerName"
      :intimacy-score="intimacyScore"
    />
    <!-- Conversation log -->
    <div ref="logRef" class="soulmate-page__log">
      <div
        v-for="msg in messages"
        :key="msg.id"
        class="soulmate-page__message"
        :class="`soulmate-page__message--${msg.role}`"
      >
        <p class="soulmate-page__bubble">{{ msg.content }}</p>
      </div>
      <div v-if="isLoading" class="soulmate-page__typing">
        <LoadingSpinner size="sm" />
      </div>
    </div>
    <!-- Input -->
    <form class="soulmate-page__input-area" @submit.prevent="send">
      <input
        v-model="inputText"
        class="soulmate-page__input"
        type="text"
        :placeholder="ko.soulmate.placeholder"
        :disabled="isLoading"
        autocomplete="off"
      />
      <button type="submit" class="soulmate-page__send" :disabled="!inputText.trim() || isLoading">
        ★
      </button>
    </form>
    <!-- Mirror suggestion toast -->
    <ChangeNotificationToast
      v-if="mirrorToast"
      :notification="mirrorToast"
      @dismiss="mirrorToast = null"
    />
    <BottomNav />
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from "vue";
import { useConversation } from "../../composables/useConversation";
import { useCurrentPartner } from "../../composables/useCurrentPartner";
import type { ChangeNotification } from "../../types/notification";

const { partner, intimacyScore, loadPartner } = useCurrentPartner();
const { messages, mirrorSuggestion, isLoading, startConversation, loadMessages, sendMessage } =
  useConversation();

const inputText = ref("");
const logRef = ref<HTMLElement | null>(null);
const mirrorToast = ref<ChangeNotification | null>(null);

const partnerId = computed(() => partner.value?.nameEn?.toLowerCase() ?? "ara");
const partnerName = computed(() => partner.value?.name ?? "");

onMounted(async () => {
  await loadPartner();
  await startConversation("daily_chat");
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

// Watch for mirror suggestions (S-SM: AI surface mirror clues)
watch(mirrorSuggestion, (suggestion) => {
  if (suggestion) {
    mirrorToast.value = {
      id: `mirror-${Date.now()}`,
      message: "거울에 새로운 단서가 드러났어요",
      linkTo: "/mirror",
      linkLabel: "거울 보기",
    };
  }
});
</script>

<style scoped>
.soulmate-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--color-bg-base);
  padding-bottom: 5rem;
}

.soulmate-page__avatar {
  flex-shrink: 0;
  max-height: 40vh;
  overflow: hidden;
}

.soulmate-page__log {
  flex: 1;
  overflow-y: auto;
  padding: var(--spacing-4) var(--spacing-6);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-4);
}

/* design-concept §7.1 대화형: no speech bubbles, line spacing only */
.soulmate-page__message {
  max-width: 80%;
}

.soulmate-page__message--user {
  align-self: flex-end;
  text-align: right;
}

.soulmate-page__message--assistant {
  align-self: flex-start;
}

.soulmate-page__bubble {
  font-family: var(--font-family-display);
  line-height: var(--line-height-loose);
  margin: 0;
  color: var(--color-text-primary);
}

.soulmate-page__message--user .soulmate-page__bubble {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.soulmate-page__message--assistant .soulmate-page__bubble {
  font-size: var(--font-size-base);
  color: var(--color-text-primary);
}

.soulmate-page__typing {
  align-self: flex-start;
  padding: var(--spacing-2);
}

.soulmate-page__input-area {
  display: flex;
  align-items: center;
  gap: var(--spacing-2);
  padding: var(--spacing-3) var(--spacing-4);
  border-top: 1px solid rgba(232, 199, 126, 0.1);
  background: var(--color-bg-surface);
}

.soulmate-page__input {
  flex: 1;
  background: transparent;
  border: none;
  color: var(--color-text-primary);
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  outline: none;
}

.soulmate-page__input::placeholder {
  color: var(--color-text-muted);
}

.soulmate-page__send {
  background: none;
  border: none;
  color: var(--color-accent-gold);
  font-size: var(--font-size-lg);
  cursor: pointer;
  transition: opacity var(--transition-fast);
}

.soulmate-page__send:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}
</style>
