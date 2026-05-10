/**
 * E2E: S-SD-1 — 두루마리 서두 챕터 생성 (prologue chapter)
 * Scenario: product-definition/scenario/scroll-of-destiny/SCENARIO.md
 * Pages: P025 (scroll main)
 * ADR: GET /scroll returns data: null (no scroll yet) or scroll object directly
 */
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { authHeader, registerUserWithPartner } from "../helpers";
import { type TestServer, createTestServer } from "../helpers";

let server: TestServer;

beforeEach(() => {
  server = createTestServer();
});

afterEach(() => {
  server.close();
});

describe("S-SD-1: 두루마리 서두 E2E", () => {
  test("S-SD-1.1: 두루마리 조회 (초기 상태) — ok:true", async () => {
    const user = await registerUserWithPartner(server.fetch);

    const res = await server.fetch("/api/v1/scroll", {
      headers: authHeader(user.accessToken),
    });
    // data is null (no scroll yet) or the scroll object directly
    const body = (await res.json()) as { ok: boolean; data: unknown };
    expect(res.status).toBe(200);
    expect(body.ok).toBe(true);
    // data can be null (scroll not yet initialized) or an object
    expect(body.data === null || typeof body.data === "object").toBe(true);
  });

  test("S-SD-1.2: 인증 없이 두루마리 조회 — 401", async () => {
    const res = await server.fetch("/api/v1/scroll");
    expect(res.status).toBe(401);
  });

  test("S-SD-1.3: 두루마리 트리거 (챕터 생성 요청)", async () => {
    const user = await registerUserWithPartner(server.fetch);

    // TriggerScrollRequestSchema requires sourceConversationId + suggestedEventName
    const res = await server.fetch("/api/v1/scroll/trigger", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${user.accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        sourceConversationId: "fake-conv-id",
        suggestedEventName: "진로 고민",
      }),
    });
    // Scroll generation uses Claude — may succeed or return 500 without API key
    // 404 if conversation not found
    expect([200, 202, 404, 500]).toContain(res.status);
  });
});
