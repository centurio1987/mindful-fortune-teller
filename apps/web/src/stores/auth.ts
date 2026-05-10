// stores/auth.ts — authentication state
import { defineStore } from "pinia";
import { computed, ref } from "vue";

export const useAuthStore = defineStore("auth", () => {
  // State — stored in memory only (not localStorage per security policy)
  const accessToken = ref<string | null>(null);

  // Getters
  const isLoggedIn = computed(() => accessToken.value !== null);

  // Actions
  function setAccessToken(token: string) {
    // TODO: implement
    accessToken.value = token;
  }

  function clearAuth() {
    // TODO: implement
    accessToken.value = null;
  }

  return { accessToken, isLoggedIn, setAccessToken, clearAuth };
});
