// composables/useAuth.ts — login, logout, token refresh
import type { LoginInput, RegisterInput } from "@wrtn/shared";
import { computed, ref } from "vue";
import * as authApi from "../api/auth.api";
import { useAuthStore } from "../stores/auth";
import { useUserStore } from "../stores/user";

/** ADR: accessToken은 메모리 전용 (architecture.md §5).
 * refreshToken은 localStorage(키: mf_rt)에 persisted —
 * 페이지 새로고침 후 세션 복원에 사용. 접근 토큰보다 덜 민감.
 */
const REFRESH_TOKEN_KEY = "mf_rt";
let _refreshToken: string | null = null;

function getStoredRefreshToken(): string | null {
  if (_refreshToken) return _refreshToken;
  if (typeof localStorage !== "undefined") {
    return localStorage.getItem(REFRESH_TOKEN_KEY);
  }
  return null;
}

function persistRefreshToken(token: string): void {
  _refreshToken = token;
  if (typeof localStorage !== "undefined") {
    localStorage.setItem(REFRESH_TOKEN_KEY, token);
  }
}

function clearRefreshToken(): void {
  _refreshToken = null;
  if (typeof localStorage !== "undefined") {
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  }
}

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
      persistRefreshToken(refreshToken);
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
    const rt = getStoredRefreshToken();
    if (!rt) return false;
    try {
      const result = await authApi.refresh(rt);
      authStore.setAccessToken(result.accessToken);
      // Persist updated refresh token if server rotates it
      if (result.refreshToken) {
        persistRefreshToken(result.refreshToken);
      }
      return true;
    } catch {
      // Refresh 만료 — 세션 초기화, 라우터 가드가 로그인으로 안내
      authStore.clearAuth();
      clearRefreshToken();
      return false;
    }
  }

  async function logout(): Promise<void> {
    const token = authStore.accessToken;
    const rt = getStoredRefreshToken();
    authStore.clearAuth();
    userStore.clearProfile();
    clearRefreshToken();
    if (token && rt) {
      // Best-effort server-side refresh token invalidation
      try {
        await authApi.logoutWithRefreshToken(rt, token);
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
