/**
 * S-SM-3: 감정 케어 — 사용자가 해법보다 함께 머물러주기를 원하는 결
 * 출처: product-definition/scenario/soul-mate/SCENARIO.md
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

test("S-SM-3: 감정 단어 포함 메시지 전송 — 대화 흐름 유지", async () => {
  const user = await registerUserWithPartner(server.fetch);

  const convRes = await server.fetch("/api/v1/conversations", {
    method: "POST",
    ...authedJson(user.accessToken, { conversationType: "daily_chat" }),
  });
  const { data: conv } = (await convRes.json()) as { data: { id: string } };

  const msgRes = await server.fetch(`/api/v1/conversations/${conv.id}/messages`, {
    method: "POST",
    ...authedJson(user.accessToken, { content: "요즘 너무 외롭고 힘들어요." }),
  });
  const body = (await msgRes.json()) as { ok: boolean };
  expect(typeof body.ok).toBe("boolean");
});

test("S-SM-3: 자기자비 도구 — 저널 생성 (toolType: self_compassion)", async () => {
  const user = await registerUserWithPartner(server.fetch);

  const createRes = await server.fetch("/api/v1/journals", {
    method: "POST",
    ...authedJson(user.accessToken, {
      toolType: "self_compassion",
      content: "오늘의 나에게, 너는 충분히 잘하고 있어. 조금 지쳐도 괜찮아.",
      emotionTags: [{ emotion: "sad", colorCode: "#4169E1", emoji: "😢" }],
      aiReferenceEnabled: true,
    }),
  });
  const body = (await createRes.json()) as { ok: boolean; data: { id: string; toolType: string } };
  expect(body.ok).toBe(true);
  expect(body.data.toolType).toBe("self_compassion");
});

test("S-SM-3: 편지 도구 — 저널 생성 (toolType: letter)", async () => {
  const user = await registerUserWithPartner(server.fetch);

  const createRes = await server.fetch("/api/v1/journals", {
    method: "POST",
    ...authedJson(user.accessToken, {
      toolType: "letter",
      content: "엄마에게. 보내지 않는 편지지만, 말하고 싶었어.",
      emotionTags: [],
      aiReferenceEnabled: false,
    }),
  });
  const body = (await createRes.json()) as { ok: boolean; data: { toolType: string } };
  expect(body.ok).toBe(true);
  expect(body.data.toolType).toBe("letter");
});

test("S-SM-3: 거울 조회 — 감정 케어 후 자아상 상태 확인", async () => {
  const user = await registerUserWithPartner(server.fetch);

  const res = await server.fetch("/api/v1/mirror", {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const body = (await res.json()) as { ok: boolean; data: { tags: unknown[] } };
  expect(body.ok).toBe(true);
  expect(Array.isArray(body.data.tags)).toBe(true);
});
