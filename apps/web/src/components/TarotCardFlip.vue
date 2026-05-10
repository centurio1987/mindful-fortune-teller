<template>
  <div class="tarot-card-flip" :class="{ flipped: isFlipped }" @click="flip">
    <!-- TODO: implement 3D flip animation -->
    <div class="tarot-card-flip__front">
      <slot name="front" />
    </div>
    <div class="tarot-card-flip__back">
      <slot name="back" />
    </div>
  </div>
</template>
<script setup lang="ts">
import { ref } from "vue";
const emit = defineEmits<(e: "flip", flipped: boolean) => void>();
// TODO: implement full flip animation
const isFlipped = ref(false);
function flip() {
  isFlipped.value = !isFlipped.value;
  emit("flip", isFlipped.value);
}
defineExpose({ flip });
</script>
