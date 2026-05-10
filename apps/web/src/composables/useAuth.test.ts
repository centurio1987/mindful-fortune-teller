/**
 * useAuth — login, logout, token refresh composable tests
 */
import { beforeEach, describe, expect, mock, test } from "bun:test";

// Lightweight in-memory auth state for mocked store
const authState = {
  token: null as string | null,
};
const userState = {
  profileCleared: false,
};

mock.module("../stores/auth", () => ({
  useAuthStore: () => ({
    get accessToken() {
      return authState.token;
    },
    get isLoggedIn() {
      return authState.token !== null;
    },
    setAccessToken: (t: string) => {
      authState.token = t;
    },
    clearAuth: () => {
      authState.token = null;
    },
  }),
}));

mock.module("../stores/user", () => ({
  useUserStore: () => ({
    clearProfile: () => {
      userState.profileCleared = true;
    },
  }),
}));

const mockLogin = mock(async (_d: unknown) => ({
  accessToken: "access-tok",
  refreshToken: "refresh-tok",
}));
const mockRegister = mock(async (_d: unknown) => ({ ok: true }));
const mockRefresh = mock(async (_t: string) => ({
  accessToken: "new-access",
  refreshToken: "new-refresh",
}));
const mockLogoutApi = mock(async (_t: string) => ({ ok: true }));
const mockLogoutWithRefreshToken = mock(async (_rt: string, _at: string) => ({ ok: true }));

mock.module("../api/auth.api", () => ({
  login: mockLogin,
  register: mockRegister,
  refresh: mockRefresh,
  logout: mockLogoutApi,
  logoutWithRefreshToken: mockLogoutWithRefreshToken,
}));

import { useAuth } from "./useAuth";

describe("useAuth", () => {
  beforeEach(() => {
    authState.token = null;
    userState.profileCleared = false;
    mockLogin.mockClear();
    mockLogoutApi.mockClear();
    mockLogoutWithRefreshToken.mockClear();
  });

  test("login calls auth API and stores token", async () => {
    const { login } = useAuth();
    await login({ email: "test@example.com", password: "password" });
    expect(authState.token).toBe("access-tok");
    expect(mockLogin).toHaveBeenCalledTimes(1);
  });

  test("login sets error and rethrows on failure", async () => {
    mockLogin.mockImplementationOnce(async () => {
      throw new Error("Invalid credentials");
    });
    const { login, error } = useAuth();
    let threw = false;
    try {
      await login({ email: "bad@b.com", password: "x" });
    } catch {
      threw = true;
    }
    expect(threw).toBe(true);
    expect(error.value).toBe("Invalid credentials");
    expect(authState.token).toBeNull();
  });

  test("logout clears auth and user state", async () => {
    authState.token = "existing-tok";
    const { logout } = useAuth();
    await logout();
    expect(authState.token).toBeNull();
    expect(userState.profileCleared).toBe(true);
  });

  test("logout clears local state even without refresh token (no server call)", async () => {
    authState.token = "tok-to-invalidate";
    // No refresh token stored in this environment — server call is skipped (best-effort)
    const { logout } = useAuth();
    await logout();
    // Local auth state is always cleared
    expect(authState.token).toBeNull();
    expect(userState.profileCleared).toBe(true);
    // Server-side call is not made when there is no refresh token
    expect(mockLogoutWithRefreshToken).not.toHaveBeenCalled();
  });

  test("isLoading is false after login completes", async () => {
    const { login, isLoading } = useAuth();
    expect(isLoading.value).toBe(false);
    await login({ email: "a@b.com", password: "p" });
    expect(isLoading.value).toBe(false);
  });
});
