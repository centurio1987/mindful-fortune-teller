/**
 * S-SD-1: 두루마리(운명의 서) 조회 및 페이지 소감 기록
 * 출처: product-definition/scenario/scroll-destiny/SCENARIO.md
 */
import { afterEach, beforeEach, expect, test } from "bun:test";
import { authHeader, registerUserWithPartner } from "../helpers/seed";
import { type TestServer, createTestServer } from "../helpers/test-server";

let server: TestServer;

beforeEach(() => {
  server = createTestServer();
});

afterEach(() => {
  server.close();
});

test("S-SD-1: GET /scroll — 스크롤 없으면 null 반환", async () => {
  const user = await registerUserWithPartner(server.fetch);

  const res = await server.fetch("/api/v1/scroll", {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const body = (await res.json()) as { ok: boolean; data: null | object };

  expect(body.ok).toBe(true);
  expect(body.data).toBeNull();
});

test("S-SD-1: GET /scroll without auth → 401", async () => {
  const res = await server.fetch("/api/v1/scroll", { method: "GET" });
  const body = (await res.json()) as { ok: boolean; error: { code: string } };
  expect(body.ok).toBe(false);
  expect(body.error.code).toBe("AUTH_MISSING");
});

test("S-SD-1: POST /scroll/trigger — 파트너 없으면 404", async () => {
  // User without partner
  const registerRes = await server.fetch("/api/v1/auth/register", {
    method: "POST",
    body: JSON.stringify({
      email: `sd1-${crypto.randomUUID().slice(0, 8)}@test.com`,
      password: "Pass123!",
      name: "SD1",
    }),
    headers: { "Content-Type": "application/json" },
  });
  const { data } = (await registerRes.json()) as { data: { accessToken: string } };

  const triggerRes = await server.fetch("/api/v1/scroll/trigger", {
    method: "POST",
    body: JSON.stringify({ sourceConversationId: "fake-id", suggestedEventName: "첫 직장" }),
    headers: { Authorization: `Bearer ${data.accessToken}`, "Content-Type": "application/json" },
  });
  const triggerBody = (await triggerRes.json()) as { ok: boolean; error: { code: string } };
  expect(triggerBody.ok).toBe(false);
  expect(triggerBody.error.code).toBe("PARTNER_NOT_FOUND");
});
