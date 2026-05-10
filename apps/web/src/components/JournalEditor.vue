<template>
  <div class="journal-editor">
    <!-- TODO: implement rich journal editor (text / voice / photo) -->
    <textarea
      class="journal-editor__textarea"
      :value="modelValue"
      :placeholder="prompt"
      @input="emit('update:modelValue', ($event.target as HTMLTextAreaElement).value)"
    />
  </div>
</template>
<script setup lang="ts">
// TODO: implement full editor with dynamic prompt, voice/photo input
defineProps<{ modelValue: string; prompt?: string }>();
const _emit = defineEmits<(e: "update:modelValue", value: string) => void>();
</script>
