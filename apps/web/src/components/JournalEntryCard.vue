<template>
  <article
    class="journal-entry-card"
    role="article"
    :aria-label="formattedDate"
    @click="emit('click')"
  >
    <header class="journal-entry-card__header">
      <time class="journal-entry-card__date" :datetime="createdAt">{{ formattedDate }}</time>
      <span
        v-if="emotionTag"
        class="journal-entry-card__emotion"
        :style="{ '--emotion-color': `var(--color-emotion-${emotionTag})` }"
        :aria-label="emotionTag"
      >
        {{ emotionEmojiMap[emotionTag] ?? '•' }}
      </span>
    </header>
    <p class="journal-entry-card__excerpt">{{ excerpt }}</p>
    <footer v-if="keywords && keywords.length > 0" class="journal-entry-card__keywords">
      <span
        v-for="kw in keywords.slice(0, 3)"
        :key="kw"
        class="journal-entry-card__keyword"
      >
        {{ kw }}
      </span>
    </footer>
  </article>
</template>

<script setup lang="ts">
import { computed } from "vue";

type Emotion = "happy" | "sad" | "angry" | "fearful" | "calm" | "lethargic" | "love";

const emotionEmojiMap: Record<Emotion, string> = {
  happy: "😊",
  sad: "😢",
  angry: "😠",
  fearful: "😨",
  calm: "😌",
  lethargic: "😴",
  love: "🥰",
};

const props = withDefaults(
  defineProps<{
    journalId: string;
    createdAt: string;
    excerpt: string;
    emotionTag?: Emotion | null;
    keywords?: string[];
  }>(),
  {
    emotionTag: null,
    keywords: () => [],
  }
);

const emit = defineEmits<{
  click: [];
}>();

const formattedDate = computed(() => {
  try {
    return new Date(props.createdAt).toLocaleDateString("ko-KR", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  } catch {
    return props.createdAt;
  }
});

const excerpt = computed(() => {
  const maxLen = 80;
  return props.excerpt.length > maxLen ? `${props.excerpt.slice(0, maxLen)}…` : props.excerpt;
});
</script>

<style scoped>
.journal-entry-card {
  padding: var(--spacing-5);
  background: var(--color-bg-surface);
  border: 1px solid rgba(232, 199, 126, 0.08);
  border-radius: var(--radius-base);
  cursor: pointer;
  transition:
    border-color var(--transition-base),
    box-shadow var(--transition-base);
}

.journal-entry-card:hover {
  border-color: rgba(232, 199, 126, 0.2);
  box-shadow: var(--shadow-sm);
}

.journal-entry-card__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--spacing-3);
}

.journal-entry-card__date {
  font-family: var(--font-family-display);
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  letter-spacing: 0.05em;
}

.journal-entry-card__emotion {
  font-size: var(--font-size-lg);
  filter: drop-shadow(0 0 4px var(--emotion-color, transparent));
}

.journal-entry-card__excerpt {
  font-family: var(--font-family-display);
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: var(--line-height-base);
  margin: 0 0 var(--spacing-3);
}

.journal-entry-card__keywords {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-1);
}

.journal-entry-card__keyword {
  font-size: var(--font-size-xs);
  color: var(--color-accent-gold-dim);
  background: rgba(232, 199, 126, 0.06);
  padding: 0.1em 0.5em;
  border-radius: var(--radius-sm);
  letter-spacing: 0.05em;
}
</style>
