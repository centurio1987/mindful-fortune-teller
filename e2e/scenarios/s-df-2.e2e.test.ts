/**
 * E2E: S-DF-2 — 운세 기반 대화: 오늘의 운세를 고민 상담으로 연결하기
 * Scenario: product-definition/scenario/daily-fortune/SCENARIO.md
 * Pages: P015 (soulmate), P016 (fortune chat)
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

describe("S-DF-2: 운세 기반 대화 E2E", () => {
  test("S-DF-2.1: fortune_based 대화 세션 생성", async () => {
    const user = await registerUserWithPartner(server.fetch);

    const res = await server.fetch("/api/v1/conversations", {
      method: "POST",
      ...authedJson(user.accessToken, {
        partnerId: user.partnerId,
        conversationType: "fortune_based",
      }),
    });
    // Conversation data is at data.id (not data.conversation.id)
    const body = (await res.json()) as {
      ok: boolean;
      data: { id: string; conversationType: string };
    };
    // Conversation creation returns 201
    expect(res.status).toBe(201);
    expect(body.ok).toBe(true);
    expect(body.data.id).toBeDefined();
    expect(body.data.conversationType).toBe("fortune_based");
  });

  test("S-DF-2.2: 대화 세션 메시지 목록 조회", async () => {
    const user = await registerUserWithPartner(server.fetch);

    const convRes = await server.fetch("/api/v1/conversations", {
      method: "POST",
      ...authedJson(user.accessToken, {
        partnerId: user.partnerId,
        conversationType: "fortune_based",
      }),
    });
    const convBody = (await convRes.json()) as { data: { id: string } };
    const convId = convBody.data.id;

    const msgsRes = await server.fetch(`/api/v1/conversations/${convId}/messages`, {
      headers: authHeader(user.accessToken),
    });
    const msgsBody = (await msgsRes.json()) as { ok: boolean; data: { messages: unknown[] } };
    expect(msgsRes.status).toBe(200);
    expect(msgsBody.ok).toBe(true);
    expect(Array.isArray(msgsBody.data.messages)).toBe(true);
  });

  test("S-DF-2.3: 다른 사용자의 대화 접근 — 403", async () => {
    const user1 = await registerUserWithPartner(server.fetch);
    const user2 = await registerUserWithPartner(server.fetch);

    const convRes = await server.fetch("/api/v1/conversations", {
      method: "POST",
      ...authedJson(user1.accessToken, {
        partnerId: user1.partnerId,
        conversationType: "daily_chat",
      }),
    });
    const convBody = (await convRes.json()) as { data: { id: string } };
    const convId = convBody.data.id;

    const msgsRes = await server.fetch(`/api/v1/conversations/${convId}/messages`, {
      headers: authHeader(user2.accessToken),
    });
    expect(msgsRes.status).toBe(403);
  });
});
