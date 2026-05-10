/**
 * E2E: S-SM-3 — 감정 케어 (emotion_care) 소울메이트 대화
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

describe("S-SM-3: 감정 케어 대화 E2E", () => {
  test("S-SM-3.1: emotion_care 세션 생성", async () => {
    const user = await registerUserWithPartner(server.fetch);

    const res = await server.fetch("/api/v1/conversations", {
      method: "POST",
      ...authedJson(user.accessToken, {
        partnerId: user.partnerId,
        conversationType: "emotion_care",
      }),
    });
    const body = (await res.json()) as {
      ok: boolean;
      data: { id: string; conversationType: string };
    };
    // Conversation creation returns 201
    expect(res.status).toBe(201);
    expect(body.data.conversationType).toBe("emotion_care");
  });

  test("S-SM-3.2: 빈 메시지 내용 전송 — 400", async () => {
    const user = await registerUserWithPartner(server.fetch);

    const convRes = await server.fetch("/api/v1/conversations", {
      method: "POST",
      ...authedJson(user.accessToken, {
        partnerId: user.partnerId,
        conversationType: "emotion_care",
      }),
    });
    const convBody = (await convRes.json()) as { data: { id: string } };
    const convId = convBody.data.id;

    const emptyMsgRes = await server.fetch(`/api/v1/conversations/${convId}/messages`, {
      method: "POST",
      ...authedJson(user.accessToken, { content: "" }),
    });
    expect(emptyMsgRes.status).toBe(400);
  });
});
