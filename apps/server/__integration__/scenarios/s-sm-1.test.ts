/**
 * S-SM-1: 소울메이트 대화 시작 및 메시지 교환
 * 출처: product-definition/scenario/soulmate/SCENARIO.md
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

test("S-SM-1: 대화 세션 생성", async () => {
  const user = await registerUserWithPartner(server.fetch);

  const res = await server.fetch("/api/v1/conversations", {
    method: "POST",
    ...authedJson(user.accessToken, { conversationType: "daily_chat" }),
  });
  const body = (await res.json()) as {
    ok: boolean;
    data: { id: string; conversationType: string; status: string };
  };

  expect(body.ok).toBe(true);
  expect(body.data.id).toBeTruthy();
  expect(body.data.conversationType).toBe("daily_chat");
  expect(body.data.status).toBe("active");
  expect(res.status).toBe(201);
});

test("S-SM-1: 파트너 미선택 상태에서 대화 생성 → 404", async () => {
  const registerRes = await server.fetch("/api/v1/auth/register", {
    method: "POST",
    body: JSON.stringify({
      email: `sm1-${crypto.randomUUID().slice(0, 8)}@test.com`,
      password: "Pass123!",
      name: "SM1",
    }),
    headers: { "Content-Type": "application/json" },
  });
  const { data } = (await registerRes.json()) as { data: { accessToken: string } };

  const convRes = await server.fetch("/api/v1/conversations", {
    method: "POST",
    body: JSON.stringify({ conversationType: "daily_chat" }),
    headers: { Authorization: `Bearer ${data.accessToken}`, "Content-Type": "application/json" },
  });
  const convBody = (await convRes.json()) as { ok: boolean; error: { code: string } };
  expect(convBody.ok).toBe(false);
  expect(convBody.error.code).toBe("PARTNER_NOT_FOUND");
});

test("S-SM-1: 대화 메시지 목록 조회 (초기: 빈 배열)", async () => {
  const user = await registerUserWithPartner(server.fetch);

  const convRes = await server.fetch("/api/v1/conversations", {
    method: "POST",
    ...authedJson(user.accessToken, { conversationType: "daily_chat" }),
  });
  const { data: conv } = (await convRes.json()) as { data: { id: string } };

  const messagesRes = await server.fetch(`/api/v1/conversations/${conv.id}/messages`, {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const messagesBody = (await messagesRes.json()) as { ok: boolean; data: { messages: unknown[] } };

  expect(messagesBody.ok).toBe(true);
  expect(messagesBody.data.messages).toHaveLength(0);
});

test("S-SM-1: 다른 사용자의 대화 메시지 조회 → 403", async () => {
  const user1 = await registerUserWithPartner(server.fetch);
  const user2 = await registerUserWithPartner(server.fetch);

  const convRes = await server.fetch("/api/v1/conversations", {
    method: "POST",
    ...authedJson(user1.accessToken, { conversationType: "daily_chat" }),
  });
  const { data: conv } = (await convRes.json()) as { data: { id: string } };

  const messagesRes = await server.fetch(`/api/v1/conversations/${conv.id}/messages`, {
    method: "GET",
    headers: authHeader(user2.accessToken),
  });
  const body = (await messagesRes.json()) as { ok: boolean; error: { code: string } };
  expect(body.ok).toBe(false);
  expect(body.error.code).toBe("AUTH_INVALID");
});
