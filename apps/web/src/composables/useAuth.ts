// composables/useAuth.ts — login, logout, token refresh
import type { LoginInput, RegisterInput } from "@wrtn/shared";
import { computed, ref } from "vue";
import * as authApi from "../api/auth.api";
import { useAuthStore } from "../stores/auth";
import { useUserStore } from "../stores/user";

/** ADR: refreshToken stored in httpOnly cookie is handled server-side.
 * Client only holds accessToken in memory (architecture.md §5).
 * We keep a small in-memory refreshToken for the SPA refresh flow.
 */
let _refreshToken: string | null = null;

export function useAuth() {
  const authStore = useAuthStore();
  const userStore = useUserStore();

  const isLoggedIn = computed(() => authStore.isLoggedIn);
  const isLoading = ref(false);
  const error = ref<string | null>(null);

  async function login(data: LoginInput): Promise<void> {
    isLoading.value = true;
    error.value = null;
    try {
      const { accessToken, refreshToken } = await authApi.login(data);
      authStore.setAccessToken(accessToken);
      _refreshToken = refreshToken;
    } catch (e) {
      error.value = e instanceof Error ? e.message : "로그인에 실패했어요";
      throw e;
    } finally {
      isLoading.value = false;
    }
  }

  async function register(data: RegisterInput): Promise<void> {
    isLoading.value = true;
    error.value = null;
    try {
      await authApi.register(data);
    } catch (e) {
      error.value = e instanceof Error ? e.message : "회원가입에 실패했어요";
      throw e;
    } finally {
      isLoading.value = false;
    }
  }

  async function refreshAccessToken(): Promise<boolean> {
    if (!_refreshToken) return false;
    try {
      const { accessToken } = await authApi.refresh(_refreshToken);
      authStore.setAccessToken(accessToken);
      return true;
    } catch {
      // Refresh failed — clear auth, redirect to login handled by router guard
      authStore.clearAuth();
      _refreshToken = null;
      return false;
    }
  }

  async function logout(): Promise<void> {
    const token = authStore.accessToken;
    authStore.clearAuth();
    userStore.clearProfile();
    _refreshToken = null;
    if (token) {
      // Best-effort server-side invalidation
      try {
        await authApi.logout(token);
      } catch {
        // Ignore — local state already cleared
      }
    }
  }

  return {
    isLoggedIn,
    isLoading,
    error,
    login,
    register,
    logout,
    refreshAccessToken,
  };
}
