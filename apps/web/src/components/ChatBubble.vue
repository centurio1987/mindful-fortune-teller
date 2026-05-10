<template>
  <div class="chat-bubble" :class="[`chat-bubble--${role}`]">
    <!-- TODO: implement chat bubble UI -->
    <p class="chat-bubble__content">{{ content }}</p>
  </div>
</template>
<script setup lang="ts">
// TODO: implement full bubble (memory quote badge, fortune link)
defineProps<{
  role: "user" | "ai";
  content: string;
  isMemoryQuote?: boolean;
}>();
</script>
