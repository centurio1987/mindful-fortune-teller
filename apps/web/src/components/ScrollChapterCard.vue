<template>
  <div class="scroll-chapter-card" @click="emit('select')">
    <!-- TODO: implement chapter card UI -->
    <h3 class="scroll-chapter-card__title">{{ title }}</h3>
    <span class="scroll-chapter-card__theme">{{ theme }}</span>
  </div>
</template>
<script setup lang="ts">
// TODO: implement full chapter card with new-page indicator
defineProps<{
  title: string;
  theme: string;
  chapterType: "prologue" | "main" | "sub";
  hasNewPage?: boolean;
}>();
const _emit = defineEmits<(e: "select") => void>();
</script>
