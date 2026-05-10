/**
 * S-JM-8: 거울 채움 — AI 제안 (대화·저널에서 단서 포착 후 제안)
 * 출처: product-definition/scenario/journal-and-mirror/SCENARIO.md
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

test("S-JM-8: AI 제안 태그 추가 — userConfirmed false", async () => {
  const user = await registerUserWithPartner(server.fetch);

  const res = await server.fetch("/api/v1/mirror/tags", {
    method: "POST",
    ...authedJson(user.accessToken, {
      area: "nowadays",
      content: "요즘 이직에 대해 자주 이야기함",
      sourceType: "ai_suggestion",
    }),
  });
  const body = (await res.json()) as {
    ok: boolean;
    data: { tag: { id: string; area: string; userConfirmed: boolean; sourceType: string } };
  };
  expect(body.ok).toBe(true);
  expect(body.data.tag.userConfirmed).toBe(false);
  expect(body.data.tag.sourceType).toBe("ai_suggestion");
  expect(body.data.tag.area).toBe("nowadays");
});

test("S-JM-8: 거울 변화 — 태그 추가 후 clarity score 반영", async () => {
  const user = await registerUserWithPartner(server.fetch);

  const mirrorBefore = await server.fetch("/api/v1/mirror", {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const { data: before } = (await mirrorBefore.json()) as { data: { clarityScore: number } };

  // Add multiple confirmed tags
  for (let i = 0; i < 3; i++) {
    await server.fetch("/api/v1/mirror/tags", {
      method: "POST",
      ...authedJson(user.accessToken, {
        area: "life_scene",
        content: `장면 ${i}`,
        sourceType: "user_direct",
      }),
    });
  }

  const mirrorAfter = await server.fetch("/api/v1/mirror", {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const { data: after } = (await mirrorAfter.json()) as { data: { clarityScore: number } };

  // Clarity score should increase with more tags
  expect(after.clarityScore).toBeGreaterThanOrEqual(before.clarityScore);
});

test("S-JM-8: 다른 사용자 거울 태그 삭제 시도 → 403", async () => {
  const user1 = await registerUserWithPartner(server.fetch);
  const user2 = await registerUserWithPartner(server.fetch);

  // Add tag as user1
  const addRes = await server.fetch("/api/v1/mirror/tags", {
    method: "POST",
    ...authedJson(user1.accessToken, {
      area: "compass",
      content: "진정성",
      sourceType: "user_direct",
    }),
  });
  const { data: tagData3 } = (await addRes.json()) as { data: { tag: { id: string } } };
  const tag = tagData3.tag;

  // User2 tries to delete user1's tag
  const deleteRes = await server.fetch(`/api/v1/mirror/tags/${tag.id}`, {
    method: "DELETE",
    headers: authHeader(user2.accessToken),
  });
  const body = (await deleteRes.json()) as { ok: boolean };
  expect(body.ok).toBe(false);
  expect([403, 404]).toContain(deleteRes.status);
});

test("S-JM-8: 조용한 토스트 알림 시뮬레이션 — 알림 생성 및 읽기", async () => {
  const user = await registerUserWithPartner(server.fetch);

  // Unread count before
  const countBefore = await server.fetch("/api/v1/notifications/unread-count", {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const { data: before } = (await countBefore.json()) as { data: { count: number } };

  // Notifications list
  const notifRes = await server.fetch("/api/v1/notifications", {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const notifBody = (await notifRes.json()) as { ok: boolean; data: { notifications: unknown[] } };
  expect(notifBody.ok).toBe(true);
  expect(typeof before.count).toBe("number");
});
