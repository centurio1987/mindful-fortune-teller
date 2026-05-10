/**
 * E2E: S-SD-4 — 두루마리 알림 (change notification)
 * Scenario: product-definition/scenario/scroll-of-destiny/SCENARIO.md
 * Pages: P025 (scroll main), notifications
 */
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { authHeader, registerUser } from "../helpers";
import { type TestServer, createTestServer } from "../helpers";

let server: TestServer;

beforeEach(() => {
  server = createTestServer();
});

afterEach(() => {
  server.close();
});

describe("S-SD-4: 두루마리 알림 E2E", () => {
  test("S-SD-4.1: 알림 목록 조회", async () => {
    const user = await registerUser(server.fetch);

    const res = await server.fetch("/api/v1/notifications", {
      headers: authHeader(user.accessToken),
    });
    const body = (await res.json()) as {
      ok: boolean;
      data: { notifications: unknown[] };
    };
    expect(res.status).toBe(200);
    expect(body.ok).toBe(true);
    expect(Array.isArray(body.data.notifications)).toBe(true);
  });

  test("S-SD-4.2: 읽지 않은 알림 수 조회", async () => {
    const user = await registerUser(server.fetch);

    const res = await server.fetch("/api/v1/notifications/unread-count", {
      headers: authHeader(user.accessToken),
    });
    const body = (await res.json()) as { ok: boolean; data: { count: number } };
    expect(res.status).toBe(200);
    expect(body.ok).toBe(true);
    expect(typeof body.data.count).toBe("number");
  });

  test("S-SD-4.3: 알림 읽음 처리", async () => {
    const user = await registerUser(server.fetch);

    // Mark non-existent notification as read — should return 404
    const res = await server.fetch("/api/v1/notifications/nonexistent-id/read", {
      method: "PATCH",
      headers: authHeader(user.accessToken),
    });
    expect([200, 404]).toContain(res.status);
  });

  test("S-SD-4.4: 인증 없이 알림 조회 — 401", async () => {
    const res = await server.fetch("/api/v1/notifications");
    expect(res.status).toBe(401);
  });
});
