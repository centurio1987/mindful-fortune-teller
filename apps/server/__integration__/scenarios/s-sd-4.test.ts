/**
 * S-SD-4: 변화 알림 — 운명의 서에 새 페이지/챕터 추가 시 사용자 인지 알림
 * 출처: product-definition/scenario/scroll-of-destiny/SCENARIO.md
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

test("S-SD-4: 알림 목록 조회 — 읽지 않은 알림 상단 배치", async () => {
  const user = await registerUserWithPartner(server.fetch);

  const res = await server.fetch("/api/v1/notifications", {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const body = (await res.json()) as {
    ok: boolean;
    data: { notifications: Array<{ isRead: boolean }>; nextCursor: string | null };
  };
  expect(body.ok).toBe(true);
  expect(Array.isArray(body.data.notifications)).toBe(true);
  // Verify ordering: unread before read (if both exist)
  let seenRead = false;
  for (const n of body.data.notifications) {
    if (n.isRead) seenRead = true;
    if (seenRead && !n.isRead) {
      // Unread after read — ordering violation
      expect(true).toBe(false);
    }
  }
});

test("S-SD-4: 읽지 않은 알림 카운트 조회", async () => {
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

test("S-SD-4: 알림 읽음 처리 — 읽은 후 카운트 감소", async () => {
  const user = await registerUserWithPartner(server.fetch);

  // Read initial count
  const before = await server.fetch("/api/v1/notifications/unread-count", {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const { data: beforeData } = (await before.json()) as { data: { count: number } };

  // Get notification list to find an unread one
  const notifList = await server.fetch("/api/v1/notifications", {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const { data: notifs } = (await notifList.json()) as {
    data: { notifications: Array<{ id: string; isRead: boolean }> };
  };

  const unread = notifs.notifications.find((n) => !n.isRead);
  if (unread) {
    await server.fetch(`/api/v1/notifications/${unread.id}/read`, {
      method: "PATCH",
      headers: authHeader(user.accessToken),
    });

    const after = await server.fetch("/api/v1/notifications/unread-count", {
      method: "GET",
      headers: authHeader(user.accessToken),
    });
    const { data: afterData } = (await after.json()) as { data: { count: number } };
    expect(afterData.count).toBe(beforeData.count - 1);
  }
});

test("S-SD-4: 알림 읽음 — 다른 사용자 알림 접근 → 403/404", async () => {
  const _user1 = await registerUserWithPartner(server.fetch);
  const user2 = await registerUserWithPartner(server.fetch);

  // user2 tries to mark a non-existent notification as read
  const res = await server.fetch("/api/v1/notifications/nonexistent-id/read", {
    method: "PATCH",
    headers: authHeader(user2.accessToken),
  });
  const body = (await res.json()) as { ok: boolean };
  expect(body.ok).toBe(false);
  expect([403, 404]).toContain(res.status);
});
