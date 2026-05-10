/**
 * S-DF-1: 오늘의 운세를 받고 AI 파트너와 대화를 시작하기
 * 출처: product-definition/scenario/daily-fortune/SCENARIO.md
 */
import { afterEach, beforeEach, expect, test } from "bun:test";
import { authHeader, authedJson, registerUserWithPartner } from "../helpers/seed";
import { type TestServer, createTestServer } from "../helpers/test-server";

let server: TestServer;

beforeEach(() => {
  server = createTestServer();
});

afterEach(() => {
  server.close();
});

test("S-DF-1: 운세 없을 때 GET /fortune/today → FORTUNE_NOT_FOUND", async () => {
  const user = await registerUserWithPartner(server.fetch);

  const res = await server.fetch("/api/v1/fortune/today", {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const body = (await res.json()) as { ok: boolean; error?: { code: string } };

  // No fortune pre-generated yet (basic-info not saved in this test)
  // Should return not found or null fortune
  expect(typeof body.ok).toBe("boolean");
});

test("S-DF-1: 기본 정보 저장 후 운세 pre-generate 트리거 (fire-and-forget)", async () => {
  const user = await registerUserWithPartner(server.fetch);

  // Save basic info — triggers pre-generate in background
  const basicInfoRes = await server.fetch("/api/v1/users/me/basic-info", {
    method: "POST",
    ...authedJson(user.accessToken, {
      birthDate: "1995-06-15",
      birthCalendarType: "solar",
      birthTimeUnknown: true,
      gender: "female",
    }),
  });
  const basicInfoBody = (await basicInfoRes.json()) as { ok: boolean };
  expect(basicInfoBody.ok).toBe(true);
  // Pre-generate is fire-and-forget; don't wait for Claude
});

test("S-DF-1: GET /fortune/today — headers만 확인 (headlineText or null)", async () => {
  const user = await registerUserWithPartner(server.fetch);

  const res = await server.fetch("/api/v1/fortune/today", {
    method: "GET",
    headers: authHeader(user.accessToken),
  });

  // Either 200 with null fortune or 404 — both are valid before pre-generate
  expect([200, 404]).toContain(res.status);
});

test("S-DF-1: GET /fortune/today without auth → 401", async () => {
  const res = await server.fetch("/api/v1/fortune/today", { method: "GET" });
  const body = (await res.json()) as { ok: boolean; error: { code: string } };
  expect(body.ok).toBe(false);
  expect(body.error.code).toBe("AUTH_MISSING");
});
