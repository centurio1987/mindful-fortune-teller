/**
 * S-SD-2: 알림 목록 조회 및 읽음 처리
 * 출처: product-definition/scenario/scroll-destiny/SCENARIO.md
 */
import { afterEach, beforeEach, expect, test } from "bun:test";
import * as notificationRepo from "../../repositories/notification-repo";
import { authHeader, registerUserWithPartner } from "../helpers/seed";
import { type TestServer, createTestServer } from "../helpers/test-server";

let server: TestServer;

beforeEach(() => {
  server = createTestServer();
});

afterEach(() => {
  server.close();
});

test("S-SD-2: GET /notifications — 초기 빈 목록", async () => {
  const user = await registerUserWithPartner(server.fetch);

  const res = await server.fetch("/api/v1/notifications", {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const body = (await res.json()) as {
    ok: boolean;
    data: { notifications: unknown[]; nextCursor: string | null };
  };

  expect(body.ok).toBe(true);
  expect(body.data.notifications).toHaveLength(0);
  expect(body.data.nextCursor).toBeNull();
});

test("S-SD-2: GET /notifications/unread-count — 초기 0", async () => {
  const user = await registerUserWithPartner(server.fetch);

  const res = await server.fetch("/api/v1/notifications/unread-count", {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const body = (await res.json()) as { ok: boolean; data: { count: number } };

  expect(body.ok).toBe(true);
  expect(body.data.count).toBe(0);
});

test("S-SD-2: 알림 추가 후 목록 조회 및 읽음 처리", async () => {
  const user = await registerUserWithPartner(server.fetch);

  // Seed a notification
  notificationRepo.create({
    userId: user.userId,
    notificationType: "scroll_new_page",
    referenceId: "page-1",
    isPersistent: true,
  });

  const listRes = await server.fetch("/api/v1/notifications", {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const listBody = (await listRes.json()) as {
    ok: boolean;
    data: { notifications: Array<{ id: string; isRead: boolean; notificationType: string }> };
  };

  expect(listBody.ok).toBe(true);
  expect(listBody.data.notifications).toHaveLength(1);
  expect(listBody.data.notifications[0]?.isRead).toBe(false);
  expect(listBody.data.notifications[0]?.notificationType).toBe("scroll_new_page");

  const notifId = listBody.data.notifications[0]?.id;
  if (!notifId) throw new Error("No notification ID");

  // Mark as read
  const readRes = await server.fetch(`/api/v1/notifications/${notifId}/read`, {
    method: "PATCH",
    headers: authHeader(user.accessToken),
  });
  const readBody = (await readRes.json()) as { ok: boolean };
  expect(readBody.ok).toBe(true);

  // Unread count should now be 0
  const countRes = await server.fetch("/api/v1/notifications/unread-count", {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const countBody = (await countRes.json()) as { data: { count: number } };
  expect(countBody.data.count).toBe(0);
});

test("S-SD-2: 다른 사용자 알림 읽음 처리 → 403", async () => {
  const user1 = await registerUserWithPartner(server.fetch);
  const user2 = await registerUserWithPartner(server.fetch);

  const notif = notificationRepo.create({
    userId: user1.userId,
    notificationType: "monthly_fortune",
  });

  const res = await server.fetch(`/api/v1/notifications/${notif.id}/read`, {
    method: "PATCH",
    headers: authHeader(user2.accessToken),
  });
  const body = (await res.json()) as { ok: boolean; error: { code: string } };
  expect(body.ok).toBe(false);
  expect(body.error.code).toBe("AUTH_INVALID");
});
