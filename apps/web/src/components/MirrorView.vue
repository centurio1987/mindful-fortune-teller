<template>
  <div class="mirror-view">
    <!-- TODO: implement 5-area mirror visualization with clarity score -->
    <slot />
  </div>
</template>
<script setup lang="ts">
// TODO: implement full mirror view with clarity glow effect
defineProps<{
  clarityScore?: number;
  nickname?: string | null;
}>();
</script>
