<template>
  <!-- Scroll page reader: 두루마리형 layout, time flows top→bottom (design-concept §7.1) -->
  <article class="scroll-page-body">
    <header class="scroll-page-body__header">
      <p class="scroll-page-body__chapter">{{ chapterTitle }}</p>
      <time v-if="createdAt" class="scroll-page-body__date" :datetime="createdAt">
        {{ formattedDate }}
      </time>
    </header>
    <div class="scroll-page-body__content">
      <!-- §3.1: memory citation ★ marker inline with AI prose -->
      <p
        v-for="(paragraph, i) in paragraphs"
        :key="i"
        class="scroll-page-body__paragraph"
        v-html="renderParagraph(paragraph)"
      />
    </div>
    <footer v-if="$slots.footer" class="scroll-page-body__footer">
      <slot name="footer" />
    </footer>
  </article>
</template>

<script setup lang="ts">
import { computed } from "vue";

const props = withDefaults(
  defineProps<{
    chapterTitle?: string;
    content: string;
    createdAt?: string | null;
  }>(),
  {
    chapterTitle: undefined,
    createdAt: null,
  }
);

const paragraphs = computed(() => props.content.split("\n\n").filter(Boolean));

const formattedDate = computed(() => {
  if (!props.createdAt) return "";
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

/**
 * ADR: ★ marker in prose is rendered as a <mark> with star-citation class.
 * Content from Claude is plain text; ★ character is the only HTML-unsafe character we inject.
 */
function renderParagraph(text: string): string {
  // Escape HTML first, then restore ★ as a styled span
  const escaped = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return escaped.replace(/★/g, '<span class="star-citation" aria-label="기억 인용">★</span>');
}
</script>

<style scoped>
.scroll-page-body {
  padding: var(--spacing-6);
  max-width: 600px;
  margin: 0 auto;
}

.scroll-page-body__header {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-1);
  margin-bottom: var(--spacing-8);
  padding-bottom: var(--spacing-4);
  border-bottom: 1px solid rgba(232, 199, 126, 0.1);
}

.scroll-page-body__chapter {
  font-family: var(--font-family-display);
  font-size: var(--font-size-xs);
  color: var(--color-accent-gold);
  letter-spacing: 0.1em;
  text-transform: uppercase;
  margin: 0;
}

.scroll-page-body__date {
  font-family: var(--font-family-display);
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.scroll-page-body__content {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-6);
}

.scroll-page-body__paragraph {
  font-family: var(--font-family-display);
  font-size: var(--font-size-base);
  color: var(--color-text-primary);
  line-height: var(--line-height-loose);
  margin: 0;
}

/* ★ memory citation inline marker (design-concept §3.1) */
:deep(.star-citation) {
  color: var(--color-accent-gold);
  font-size: 0.8em;
  vertical-align: super;
  cursor: pointer;
  transition: opacity var(--transition-fast);
}

:deep(.star-citation:hover) {
  opacity: 0.7;
}

.scroll-page-body__footer {
  margin-top: var(--spacing-10);
  padding-top: var(--spacing-6);
  border-top: 1px solid rgba(232, 199, 126, 0.1);
}
</style>
