/**
 * E2E: S-SM-1 — 일상 대화 (daily_chat) 소울메이트 대화
 * Scenario: product-definition/scenario/soul-mate/SCENARIO.md
 * Pages: P015 (soulmate chat)
 */
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { authedJson, registerUserWithPartner } from "../helpers";
import { type TestServer, createTestServer } from "../helpers";

let server: TestServer;

beforeEach(() => {
  server = createTestServer();
});

afterEach(() => {
  server.close();
});

describe("S-SM-1: 일상 대화 E2E", () => {
  test("S-SM-1.1: daily_chat 대화 세션 생성", async () => {
    const user = await registerUserWithPartner(server.fetch);

    const res = await server.fetch("/api/v1/conversations", {
      method: "POST",
      ...authedJson(user.accessToken, {
        partnerId: user.partnerId,
        conversationType: "daily_chat",
      }),
    });
    const body = (await res.json()) as {
      ok: boolean;
      data: { id: string; conversationType: string; status: string };
    };
    // Conversation creation returns 201
    expect(res.status).toBe(201);
    expect(body.ok).toBe(true);
    expect(body.data.conversationType).toBe("daily_chat");
    expect(body.data.status).toBe("active");
  });

  test("S-SM-1.2: 유효하지 않은 conversationType — 400", async () => {
    // ADR: CreateConversationRequestSchema only validates conversationType (not partnerId)
    const user = await registerUserWithPartner(server.fetch);

    const res = await server.fetch("/api/v1/conversations", {
      method: "POST",
      ...authedJson(user.accessToken, {
        conversationType: "unknown_type",
      }),
    });
    expect(res.status).toBe(400);
  });

  test("S-SM-1.3: 유효하지 않은 conversationType — 400", async () => {
    const user = await registerUserWithPartner(server.fetch);

    const res = await server.fetch("/api/v1/conversations", {
      method: "POST",
      ...authedJson(user.accessToken, {
        partnerId: user.partnerId,
        conversationType: "invalid_type",
      }),
    });
    expect(res.status).toBe(400);
  });
});
