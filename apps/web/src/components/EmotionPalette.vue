<template>
  <div class="emotion-palette" role="group" :aria-label="ko.journal.emotion">
    <button
      v-for="emotion in emotions"
      :key="emotion.key"
      type="button"
      class="emotion-palette__item"
      :class="{ 'emotion-palette__item--selected': modelValue === emotion.key }"
      :style="{ '--emotion-color': `var(--color-emotion-${emotion.key})` }"
      :aria-label="emotion.label"
      :aria-pressed="modelValue === emotion.key"
      @click="select(emotion.key)"
    >
      <span class="emotion-palette__emoji" aria-hidden="true">{{ emotion.emoji }}</span>
    </button>
  </div>
</template>

<script setup lang="ts">
type Emotion = "happy" | "sad" | "angry" | "fearful" | "calm" | "lethargic" | "love";

const emotions: { key: Emotion; emoji: string; label: string }[] = [
  { key: "happy", emoji: "😊", label: "기쁨" },
  { key: "sad", emoji: "😢", label: "슬픔" },
  { key: "angry", emoji: "😠", label: "화남" },
  { key: "fearful", emoji: "😨", label: "두려움" },
  { key: "calm", emoji: "😌", label: "평온" },
  { key: "lethargic", emoji: "😴", label: "무기력" },
  { key: "love", emoji: "🥰", label: "사랑" },
];

defineProps<{
  modelValue?: Emotion | null;
}>();

const emit = defineEmits<{
  "update:modelValue": [value: Emotion];
}>();

function select(key: Emotion) {
  emit("update:modelValue", key);
}
</script>

<style scoped>
.emotion-palette {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-2);
  justify-content: center;
}

.emotion-palette__item {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 3rem;
  height: 3rem;
  border-radius: var(--radius-full);
  background: var(--color-bg-elevated);
  border: 1px solid transparent;
  cursor: pointer;
  transition:
    border-color var(--transition-base),
    box-shadow var(--transition-base),
    transform var(--transition-fast);
}

.emotion-palette__item:hover {
  border-color: rgba(232, 199, 126, 0.3);
  transform: scale(1.08);
}

.emotion-palette__item--selected {
  border-color: var(--emotion-color, var(--color-accent-gold));
  box-shadow: 0 0 12px var(--emotion-color, var(--color-accent-gold));
}

.emotion-palette__emoji {
  font-size: 1.4rem;
  line-height: 1;
}
</style>
