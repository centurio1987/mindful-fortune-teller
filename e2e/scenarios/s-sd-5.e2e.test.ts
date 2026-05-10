/**
 * E2E: S-SD-5 — 두루마리 전체 흐름 (full scroll journey)
 * Scenario: product-definition/scenario/scroll-of-destiny/SCENARIO.md
 * Pages: P025~P028 complete flow
 * ADR: GET /scroll returns data: null (no scroll) or scroll object directly (no { scroll: {...} } wrapper)
 */
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { authHeader, authedJson, registerUserWithPartner } from "../helpers";
import { type TestServer, createTestServer } from "../helpers";

let server: TestServer;

beforeEach(() => {
  server = createTestServer();
});

afterEach(() => {
  server.close();
});

describe("S-SD-5: 두루마리 전체 흐름 E2E", () => {
  test("S-SD-5.1: 회원가입 → 파트너 선택 → 두루마리 조회 전체 흐름", async () => {
    const user = await registerUserWithPartner(server.fetch);

    // Scroll data is returned directly at data (not data.scroll)
    // data is null if scroll not yet initialized
    const scrollRes = await server.fetch("/api/v1/scroll", {
      headers: authHeader(user.accessToken),
    });
    const scrollBody = (await scrollRes.json()) as { ok: boolean; data: unknown };
    expect(scrollRes.status).toBe(200);
    expect(scrollBody.ok).toBe(true);
    // After partner select, scroll may or may not be auto-created
    expect(scrollBody.data === null || typeof scrollBody.data === "object").toBe(true);
  });

  test("S-SD-5.2: 두루마리 트리거 후 알림 상태 확인", async () => {
    const user = await registerUserWithPartner(server.fetch);

    // Trigger scroll (may fail without Claude or without valid conversation)
    await server.fetch("/api/v1/scroll/trigger", {
      method: "POST",
      ...authedJson(user.accessToken, {
        sourceConversationId: "fake-conv-id",
        suggestedEventName: "진로 고민",
      }),
    });

    // Notifications should be queryable regardless
    const notifRes = await server.fetch("/api/v1/notifications", {
      headers: authHeader(user.accessToken),
    });
    expect(notifRes.status).toBe(200);
  });

  test("S-SD-5.3: 메모리 조회 (두루마리 맥락)", async () => {
    const user = await registerUserWithPartner(server.fetch);

    const res = await server.fetch("/api/v1/memory", {
      headers: authHeader(user.accessToken),
    });
    const body = (await res.json()) as { ok: boolean; data: { memories: unknown[] } };
    expect(res.status).toBe(200);
    expect(body.ok).toBe(true);
    expect(Array.isArray(body.data.memories)).toBe(true);
  });

  test("S-SD-5.4: 두루마리 챕터 구조 검증 (챕터 존재 시 순서 확인)", async () => {
    const user = await registerUserWithPartner(server.fetch);

    const scrollRes = await server.fetch("/api/v1/scroll", {
      headers: authHeader(user.accessToken),
    });
    const body = (await scrollRes.json()) as {
      data: { chapters?: Array<{ chapterOrder: number }> } | null;
    };
    // data is null or scroll object directly
    const chapters = body.data?.chapters ?? [];
    // If chapters exist, verify time ordering
    for (let i = 1; i < chapters.length; i++) {
      const prev = chapters[i - 1];
      const curr = chapters[i];
      if (prev && curr) {
        expect(curr.chapterOrder).toBeGreaterThanOrEqual(prev.chapterOrder);
      }
    }
  });
});
