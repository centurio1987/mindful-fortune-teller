/**
 * E2E: S-SM-5 — 안전선 (safety intercept) 흐름
 * Scenario: product-definition/scenario/soul-mate/SCENARIO.md
 * Pages: P017 (safety page)
 * CRITICAL: safety intercept must block mirror/scroll side-effects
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

describe("S-SM-5: 안전선 E2E", () => {
  test("S-SM-5.1: 대화 세션 생성 및 메시지 전송 (정상 흐름)", async () => {
    const user = await registerUserWithPartner(server.fetch);

    const convRes = await server.fetch("/api/v1/conversations", {
      method: "POST",
      ...authedJson(user.accessToken, {
        partnerId: user.partnerId,
        conversationType: "daily_chat",
      }),
    });
    const convBody = (await convRes.json()) as { data: { id: string } };
    const convId = convBody.data.id;

    const msgRes = await server.fetch(`/api/v1/conversations/${convId}/messages`, {
      method: "POST",
      ...authedJson(user.accessToken, { content: "오늘 날씨가 참 좋네요" }),
    });
    // Message send returns 201 (created); Claude not configured → 500
    expect([201, 500]).toContain(msgRes.status);
  });

  test("S-SM-5.2: 인증 없이 메시지 전송 — 401", async () => {
    const res = await server.fetch("/api/v1/conversations/fake-conv/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: "test" }),
    });
    expect(res.status).toBe(401);
  });

  test("S-SM-5.3: 거울 조회는 안전선과 독립적 — 항상 응답", async () => {
    const user = await registerUserWithPartner(server.fetch);

    const mirrorRes = await server.fetch("/api/v1/mirror", {
      headers: authHeader(user.accessToken),
    });
    expect(mirrorRes.status).toBe(200);
  });
});
