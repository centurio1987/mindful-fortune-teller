<template>
  <div class="partner-avatar">
    <!-- TODO: implement partner avatar with intimacy glow -->
    <img
      v-if="illustrationUrl"
      :src="illustrationUrl"
      :alt="name"
      class="partner-avatar__image"
    />
    <span v-else class="partner-avatar__placeholder">{{ name?.[0] }}</span>
  </div>
</template>
<script setup lang="ts">
// TODO: implement full avatar with star-particle intimacy effect
defineProps<{
  name?: string;
  illustrationUrl?: string;
  intimacyScore?: number;
}>();
</script>
