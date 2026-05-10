/**
 * E2E: S-FC — AI 파트너가 사용자를 파악하고 소울메이트로 발전하는 first-contact 흐름
 * Scenario: product-definition/scenario/first-contact/SCENARIO.md
 * Pages: P001~P009 (onboarding flow)
 */
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { authHeader, authedJson, jsonBody, registerUser } from "../helpers";
import { type TestServer, createTestServer } from "../helpers";

let server: TestServer;

beforeEach(() => {
  server = createTestServer();
});

afterEach(() => {
  server.close();
});

describe("S-FC: first contact onboarding E2E", () => {
  test("S-FC.1: 회원가입 후 파트너 목록 조회", async () => {
    const user = await registerUser(server.fetch);

    const res = await server.fetch("/api/v1/partners", {
      method: "GET",
      headers: authHeader(user.accessToken),
    });
    const body = (await res.json()) as { ok: boolean; data: { partners: unknown[] } };
    expect(res.status).toBe(200);
    expect(body.ok).toBe(true);
    expect(body.data.partners.length).toBeGreaterThan(0);
  });

  test("S-FC.2: 파트너 선택 및 말투 설정", async () => {
    const user = await registerUser(server.fetch);

    const partnersRes = await server.fetch("/api/v1/partners", {
      headers: authHeader(user.accessToken),
    });
    const partnersBody = (await partnersRes.json()) as {
      ok: boolean;
      data: { partners: Array<{ id: string }> };
    };
    const partnerId = partnersBody.data.partners[0]?.id;
    expect(partnerId).toBeDefined();

    const selectRes = await server.fetch("/api/v1/partners/select", {
      method: "PUT",
      ...authedJson(user.accessToken, { partnerId, speechTonePreference: "formal" }),
    });
    const selectBody = (await selectRes.json()) as { ok: boolean };
    // Partner select returns 201 (Created)
    expect(selectRes.status).toBe(201);
    expect(selectBody.ok).toBe(true);
  });

  test("S-FC.3: 기본 정보 저장 (사주 계산 트리거)", async () => {
    const user = await registerUser(server.fetch);

    const partnersRes = await server.fetch("/api/v1/partners", {
      headers: authHeader(user.accessToken),
    });
    const pBody = (await partnersRes.json()) as {
      data: { partners: Array<{ id: string }> };
    };
    const partnerId = pBody.data.partners[0]?.id;
    await server.fetch("/api/v1/partners/select", {
      method: "PUT",
      ...authedJson(user.accessToken, { partnerId, speechTonePreference: "formal" }),
    });

    const basicInfoRes = await server.fetch("/api/v1/users/me/basic-info", {
      method: "POST",
      ...authedJson(user.accessToken, {
        name: "테스트",
        birthDate: "1995-03-15",
        birthCalendarType: "solar",
        birthTime: null,
        gender: "female",
      }),
    });
    const basicBody = (await basicInfoRes.json()) as { ok: boolean };
    expect(basicInfoRes.status).toBe(200);
    expect(basicBody.ok).toBe(true);
  });

  test("S-FC.4: 온보딩 완료 후 프로필 조회", async () => {
    const user = await registerUser(server.fetch);

    const meRes = await server.fetch("/api/v1/users/me", {
      headers: authHeader(user.accessToken),
    });
    // The user profile is at data.id (not data.user.id)
    const meBody = (await meRes.json()) as { ok: boolean; data: { id: string } };
    expect(meRes.status).toBe(200);
    expect(meBody.ok).toBe(true);
    expect(meBody.data.id).toBe(user.userId);
  });

  test("S-FC.5: 인증 없이 파트너 선택 — 401", async () => {
    const res = await server.fetch("/api/v1/partners/select", {
      method: "PUT",
      ...jsonBody({ partnerId: "fake-id", speechTonePreference: "formal" }),
    });
    expect(res.status).toBe(401);
  });
});
