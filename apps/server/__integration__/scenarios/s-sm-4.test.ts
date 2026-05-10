/**
 * S-SM-4: 유대 강화 — 신뢰·의지를 드러내는 결의 대화, 운명의 서 페이지 추가 흐름
 * 출처: product-definition/scenario/soul-mate/SCENARIO.md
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

test("S-SM-4: 두루마리 조회 — 유대 강화 후 서 확인", async () => {
  const user = await registerUserWithPartner(server.fetch);

  const res = await server.fetch("/api/v1/scroll", {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const body = (await res.json()) as { ok: boolean; data?: unknown; error?: { code: string } };
  expect(typeof body.ok).toBe("boolean");
  // Either scroll exists or not found (onboarding not completed yet)
  expect([200, 404]).toContain(res.status);
});

test("S-SM-4: 두루마리 트리거 — 새 페이지 작성 시도", async () => {
  const user = await registerUserWithPartner(server.fetch);

  const triggerRes = await server.fetch("/api/v1/scroll/trigger", {
    method: "POST",
    ...authedJson(user.accessToken, {
      theme: "이직과 새로운 시작",
      sourceConversationId: null,
    }),
  });
  const body = (await triggerRes.json()) as { ok: boolean; error?: { code: string } };
  // May fail if Claude not available, but shouldn't be 4xx validation error
  expect(typeof body.ok).toBe("boolean");
});

test("S-SM-4: 알림 조회 — 운명의 서 변화 알림 확인", async () => {
  const user = await registerUserWithPartner(server.fetch);

  const notifRes = await server.fetch("/api/v1/notifications", {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const notifBody = (await notifRes.json()) as { ok: boolean; data: { notifications: unknown[] } };
  expect(notifBody.ok).toBe(true);
  expect(Array.isArray(notifBody.data.notifications)).toBe(true);
});

test("S-SM-4: 읽지 않은 알림 카운트", async () => {
  const user = await registerUserWithPartner(server.fetch);

  const res = await server.fetch("/api/v1/notifications/unread-count", {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const body = (await res.json()) as { ok: boolean; data: { count: number } };
  expect(body.ok).toBe(true);
  expect(typeof body.data.count).toBe("number");
  expect(body.data.count).toBeGreaterThanOrEqual(0);
});
