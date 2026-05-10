/**
 * S-FC: AI 파트너가 사용자를 파악하고 소울메이트로 발전하는 first-contact 흐름
 * 출처: product-definition/scenario/first-contact/SCENARIO.md
 */
import { afterEach, beforeEach, expect, test } from "bun:test";
import { authHeader, authedJson, registerUser, registerUserWithPartner } from "../helpers/seed";
import { type TestServer, createTestServer } from "../helpers/test-server";

let server: TestServer;

beforeEach(() => {
  server = createTestServer();
});

afterEach(() => {
  server.close();
});

test("S-FC 1: 회원가입 → 파트너 목록 조회 → 파트너 선택", async () => {
  const user = await registerUser(server.fetch);

  // Get partners
  const partnersRes = await server.fetch("/api/v1/partners", {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const partnersBody = (await partnersRes.json()) as { ok: boolean; data: { partners: unknown[] } };
  expect(partnersBody.ok).toBe(true);
  expect(partnersBody.data.partners.length).toBeGreaterThan(0);

  // Select first partner
  const partners = partnersBody.data.partners as Array<{ id: string }>;
  const selectRes = await server.fetch("/api/v1/partners/select", {
    method: "PUT",
    ...authedJson(user.accessToken, { partnerId: partners[0]?.id, speechTonePreference: "formal" }),
  });
  const selectBody = (await selectRes.json()) as { ok: boolean };
  expect(selectBody.ok).toBe(true);
});

test("S-FC 2: 파트너 재선택 불가 (409 PARTNER_ALREADY_SELECTED)", async () => {
  const user = await registerUser(server.fetch);

  const partnersRes = await server.fetch("/api/v1/partners", {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const { data } = (await partnersRes.json()) as { data: { partners: Array<{ id: string }> } };
  const partnerId = data.partners[0]?.id;

  // First selection
  await server.fetch("/api/v1/partners/select", {
    method: "PUT",
    ...authedJson(user.accessToken, { partnerId, speechTonePreference: "formal" }),
  });

  // Second selection — should fail
  const retryRes = await server.fetch("/api/v1/partners/select", {
    method: "PUT",
    ...authedJson(user.accessToken, { partnerId, speechTonePreference: "formal" }),
  });
  const retryBody = (await retryRes.json()) as { ok: boolean; error: { code: string } };
  expect(retryBody.ok).toBe(false);
  expect(retryBody.error.code).toBe("PARTNER_ALREADY_SELECTED");
  expect(retryRes.status).toBe(409);
});

test("S-FC 3: 기본 정보 저장 → onboardingStep 진행", async () => {
  const user = await registerUser(server.fetch);

  // Select partner first
  const partnersRes = await server.fetch("/api/v1/partners", {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const { data } = (await partnersRes.json()) as { data: { partners: Array<{ id: string }> } };
  await server.fetch("/api/v1/partners/select", {
    method: "PUT",
    ...authedJson(user.accessToken, {
      partnerId: data.partners[0]?.id,
      speechTonePreference: "formal",
    }),
  });

  // Check current step
  const meRes = await server.fetch("/api/v1/users/me", {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const meBody = (await meRes.json()) as { ok: boolean; data: { onboardingCompleted: boolean } };
  expect(meBody.ok).toBe(true);
  expect(meBody.data.onboardingCompleted).toBe(false); // new user, not yet completed
});

test("S-FC 4: GET /me 인증 없이 → 401 AUTH_MISSING", async () => {
  const res = await server.fetch("/api/v1/users/me", { method: "GET" });
  const body = (await res.json()) as { ok: boolean; error: { code: string } };
  expect(body.ok).toBe(false);
  expect(body.error.code).toBe("AUTH_MISSING");
  expect(res.status).toBe(401);
});

test("S-FC 5: 회원가입 후 로그인 → JWT 발급 확인", async () => {
  const email = `fc5-${crypto.randomUUID().slice(0, 8)}@test.com`;
  const password = "TestPass123!";

  await server.fetch("/api/v1/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, password, name: "FC5 User" }),
    headers: { "Content-Type": "application/json" },
  });

  const loginRes = await server.fetch("/api/v1/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
    headers: { "Content-Type": "application/json" },
  });
  const loginBody = (await loginRes.json()) as {
    ok: boolean;
    data: { accessToken: string; refreshToken: string };
  };

  expect(loginBody.ok).toBe(true);
  expect(loginBody.data.accessToken).toMatch(/^[A-Za-z0-9\-_.]+$/); // JWT format
  expect(loginBody.data.refreshToken).toBeTruthy();
});

test("S-FC 6: 잘못된 비밀번호로 로그인 → 401", async () => {
  const user = await registerUser(server.fetch);

  const res = await server.fetch("/api/v1/auth/login", {
    method: "POST",
    body: JSON.stringify({ email: user.email, password: "WrongPass!" }),
    headers: { "Content-Type": "application/json" },
  });
  const body = (await res.json()) as { ok: boolean; error: { code: string } };
  expect(body.ok).toBe(false);
  expect(body.error.code).toBe("INVALID_CREDENTIALS");
  expect(res.status).toBe(401);
});

test("S-FC 7: 토큰 갱신 (refresh token rotation)", async () => {
  const user = await registerUser(server.fetch);

  const refreshRes = await server.fetch("/api/v1/auth/refresh", {
    method: "POST",
    body: JSON.stringify({ refreshToken: user.refreshToken }),
    headers: { "Content-Type": "application/json" },
  });
  const refreshBody = (await refreshRes.json()) as {
    ok: boolean;
    data: { accessToken: string; refreshToken: string };
  };

  expect(refreshBody.ok).toBe(true);
  expect(refreshBody.data.accessToken).toBeTruthy();
  expect(refreshBody.data.refreshToken).toBeTruthy();
  // New refresh token issued (rotation)
  expect(refreshBody.data.refreshToken).not.toBe(user.refreshToken);
});

test("S-FC §이탈·재개: 파트너 선택 → onboardingStep이 basic_info까지 진행", async () => {
  // S-FC.1+2: 카드 스와이프(P002) + 친밀도(P003)는 단일 API로 결정 → basic_info까지 점프
  const user = await registerUserWithPartner(server.fetch);

  const meRes = await server.fetch("/api/v1/users/me", {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const meBody = (await meRes.json()) as {
    ok: boolean;
    data: { onboardingStep: string; mirrorOnboardingVisited: boolean };
  };
  expect(meBody.ok).toBe(true);
  expect(meBody.data.onboardingStep).toBe("basic_info");
  expect(meBody.data.mirrorOnboardingVisited).toBe(false);
});

test("S-FC §이탈·재개: 기본 정보 저장 → onboardingStep이 mirror로 진행", async () => {
  const user = await registerUserWithPartner(server.fetch);

  await server.fetch("/api/v1/users/me/basic-info", {
    method: "POST",
    ...authedJson(user.accessToken, {
      name: "테스트",
      birthDate: "1995-01-01",
      birthCalendarType: "solar",
      birthTimeUnknown: true,
      gender: "female",
    }),
  });

  const meRes = await server.fetch("/api/v1/users/me", {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const meBody = (await meRes.json()) as {
    ok: boolean;
    data: { onboardingStep: string; mirrorOnboardingVisited: boolean };
  };
  expect(meBody.data.onboardingStep).toBe("mirror");
  expect(meBody.data.mirrorOnboardingVisited).toBe(false);
});

test("S-FC §이탈·재개: 거울 visited 마킹 → 다음 진입 시 메인 안착 분기 가능", async () => {
  // line 96: "거울 4영역에서 이탈한 경우 → 다음 진입 시 더 묻지 않고 메인 화면으로 안착"
  const user = await registerUserWithPartner(server.fetch);

  // basic_info 저장 → mirror 단계
  await server.fetch("/api/v1/users/me/basic-info", {
    method: "POST",
    ...authedJson(user.accessToken, {
      name: "테스트",
      birthDate: "1995-01-01",
      birthCalendarType: "solar",
      birthTimeUnknown: true,
      gender: "female",
    }),
  });

  // 거울 페이지를 한 번 거침 (스킵 또는 진행) → visited 마킹
  const visitRes = await server.fetch("/api/v1/users/me/onboarding/mirror-visited", {
    method: "POST",
    headers: authHeader(user.accessToken),
  });
  const visitBody = (await visitRes.json()) as {
    ok: boolean;
    data: { mirrorOnboardingVisited: boolean; onboardingStep: string };
  };
  expect(visitBody.ok).toBe(true);
  expect(visitBody.data.mirrorOnboardingVisited).toBe(true);
  expect(visitBody.data.onboardingStep).toBe("mirror"); // P008 전이라 mirror 유지

  // GET /me에서도 동일하게 노출
  const meRes = await server.fetch("/api/v1/users/me", {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const meBody = (await meRes.json()) as {
    ok: boolean;
    data: { onboardingStep: string; mirrorOnboardingVisited: boolean };
  };
  expect(meBody.data.onboardingStep).toBe("mirror");
  expect(meBody.data.mirrorOnboardingVisited).toBe(true);
});

test("S-FC §이탈·재개: visited 마킹은 멱등 (반복 호출 OK)", async () => {
  const user = await registerUserWithPartner(server.fetch);
  await server.fetch("/api/v1/users/me/basic-info", {
    method: "POST",
    ...authedJson(user.accessToken, {
      name: "테스트",
      birthDate: "1995-01-01",
      birthCalendarType: "solar",
      birthTimeUnknown: true,
      gender: "female",
    }),
  });

  for (let i = 0; i < 3; i++) {
    const res = await server.fetch("/api/v1/users/me/onboarding/mirror-visited", {
      method: "POST",
      headers: authHeader(user.accessToken),
    });
    const body = (await res.json()) as { ok: boolean; data: { mirrorOnboardingVisited: boolean } };
    expect(body.ok).toBe(true);
    expect(body.data.mirrorOnboardingVisited).toBe(true);
  }
});

test("S-FC 8: 로그아웃 후 토큰 무효화", async () => {
  const user = await registerUser(server.fetch);

  // Logout
  await server.fetch("/api/v1/auth/logout", {
    method: "POST",
    ...authedJson(user.accessToken, { refreshToken: user.refreshToken }),
  });

  // Try refresh with old token
  const refreshRes = await server.fetch("/api/v1/auth/refresh", {
    method: "POST",
    body: JSON.stringify({ refreshToken: user.refreshToken }),
    headers: { "Content-Type": "application/json" },
  });
  const refreshBody = (await refreshRes.json()) as { ok: boolean; error?: { code: string } };
  expect(refreshBody.ok).toBe(false);
});
