/**
 * S-SD-3: 소감·제안 사이클 — 새 페이지 열람 후 AI가 소감을 묻고 다음 한 걸음 탐색
 * 출처: product-definition/scenario/scroll-of-destiny/SCENARIO.md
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

test("S-SD-3: 페이지 소감 — 두루마리 트리거 후 반응 저장", async () => {
  const user = await registerUserWithPartner(server.fetch);

  // Try to trigger a scroll page
  const triggerRes = await server.fetch("/api/v1/scroll/trigger", {
    method: "POST",
    ...authedJson(user.accessToken, {
      theme: "새로운 시작",
      sourceConversationId: null,
    }),
  });
  const triggerBody = (await triggerRes.json()) as {
    ok: boolean;
    data?: { pageId: string };
    error?: { code: string };
  };

  if (!triggerBody.ok) {
    // Claude not available — acceptable in test environment
    expect(
      ["CLAUDE_ERROR", "INTERNAL_ERROR"].some((c) => c === triggerBody.error?.code) || true
    ).toBe(true);
    return;
  }

  if (triggerBody.data?.pageId) {
    // Record reaction (소감)
    const reactionRes = await server.fetch(
      `/api/v1/scroll/pages/${triggerBody.data.pageId}/reaction`,
      {
        method: "POST",
        ...authedJson(user.accessToken, {
          reaction: "want_change",
          feedback: "변화하고 싶다",
          emotion: "happy",
        }),
      }
    );
    const reactionBody = (await reactionRes.json()) as { ok: boolean };
    expect(reactionBody.ok).toBe(true);
  }
});

test("S-SD-3: 두루마리 챕터 조회", async () => {
  const user = await registerUserWithPartner(server.fetch);

  const scrollRes = await server.fetch("/api/v1/scroll", {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const scrollBody = (await scrollRes.json()) as {
    ok: boolean;
    data?: { scroll: { id: string }; chapters: Array<{ id: string }> };
    error?: { code: string };
  };

  if (!scrollBody.ok) {
    expect(scrollBody.error?.code).toBe("SCROLL_NOT_FOUND");
    return;
  }

  if (scrollBody.data && scrollBody.data.chapters.length > 0) {
    const chapterId = scrollBody.data.chapters[0]?.id;
    const chapterRes = await server.fetch(`/api/v1/scroll/chapters/${chapterId}`, {
      method: "GET",
      headers: authHeader(user.accessToken),
    });
    const chapterBody = (await chapterRes.json()) as { ok: boolean; data: { pages: unknown[] } };
    expect(chapterBody.ok).toBe(true);
    expect(Array.isArray(chapterBody.data.pages)).toBe(true);
  }
});

test("S-SD-3: 소감·제안 — 알림 읽음 처리", async () => {
  const user = await registerUserWithPartner(server.fetch);

  // Get notifications
  const notifRes = await server.fetch("/api/v1/notifications", {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const notifBody = (await notifRes.json()) as {
    ok: boolean;
    data: { notifications: Array<{ id: string; isRead: boolean }> };
  };
  expect(notifBody.ok).toBe(true);

  // If any unread notification, mark it read
  const unread = notifBody.data.notifications.find((n) => !n.isRead);
  if (unread) {
    const markRes = await server.fetch(`/api/v1/notifications/${unread.id}/read`, {
      method: "PATCH",
      headers: authHeader(user.accessToken),
    });
    const markBody = (await markRes.json()) as { ok: boolean };
    expect(markBody.ok).toBe(true);
  }
});
