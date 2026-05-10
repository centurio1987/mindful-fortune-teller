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
const mockRefresh = mock(async (_t: string) => ({ accessToken: "new-access" }));
const mockLogoutApi = mock(async (_t: string) => ({ ok: true }));

mock.module("../api/auth.api", () => ({
  login: mockLogin,
  register: mockRegister,
  refresh: mockRefresh,
  logout: mockLogoutApi,
}));

import { useAuth } from "./useAuth";

describe("useAuth", () => {
  beforeEach(() => {
    authState.token = null;
    userState.profileCleared = false;
    mockLogin.mockClear();
    mockLogoutApi.mockClear();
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

  test("logout calls server-side invalidation when token exists", async () => {
    authState.token = "tok-to-invalidate";
    const { logout } = useAuth();
    await logout();
    expect(mockLogoutApi).toHaveBeenCalledWith("tok-to-invalidate");
  });

  test("isLoading is false after login completes", async () => {
    const { login, isLoading } = useAuth();
    expect(isLoading.value).toBe(false);
    await login({ email: "a@b.com", password: "p" });
    expect(isLoading.value).toBe(false);
  });
});
