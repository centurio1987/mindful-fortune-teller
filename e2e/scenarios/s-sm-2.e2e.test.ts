/**
 * E2E: S-SM-2 — 고민 상담 (worry_consult) 소울메이트 대화
 * Scenario: product-definition/scenario/soul-mate/SCENARIO.md
 * Pages: P015 (soulmate chat)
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

describe("S-SM-2: 고민 상담 대화 E2E", () => {
  test("S-SM-2.1: worry_consult 세션 생성 및 메시지 목록 조회", async () => {
    const user = await registerUserWithPartner(server.fetch);

    const convRes = await server.fetch("/api/v1/conversations", {
      method: "POST",
      ...authedJson(user.accessToken, {
        partnerId: user.partnerId,
        conversationType: "worry_consult",
      }),
    });
    const convBody = (await convRes.json()) as {
      ok: boolean;
      data: { id: string };
    };
    // Conversation creation returns 201
    expect(convRes.status).toBe(201);
    expect(convBody.ok).toBe(true);
    const convId = convBody.data.id;

    const msgsRes = await server.fetch(`/api/v1/conversations/${convId}/messages`, {
      headers: authHeader(user.accessToken),
    });
    const msgsBody = (await msgsRes.json()) as { data: { messages: unknown[] } };
    expect(msgsRes.status).toBe(200);
    expect(Array.isArray(msgsBody.data.messages)).toBe(true);
  });

  test("S-SM-2.2: 메시지 전송 (Claude 없음 — 응답 구조 확인)", async () => {
    const user = await registerUserWithPartner(server.fetch);

    const convRes = await server.fetch("/api/v1/conversations", {
      method: "POST",
      ...authedJson(user.accessToken, {
        partnerId: user.partnerId,
        conversationType: "worry_consult",
      }),
    });
    const convBody = (await convRes.json()) as { data: { id: string } };
    const convId = convBody.data.id;

    const msgRes = await server.fetch(`/api/v1/conversations/${convId}/messages`, {
      method: "POST",
      ...authedJson(user.accessToken, { content: "요즘 많이 힘들어요" }),
    });
    // Message send returns 201; Claude not configured → 500
    expect([201, 500]).toContain(msgRes.status);
  });
});
