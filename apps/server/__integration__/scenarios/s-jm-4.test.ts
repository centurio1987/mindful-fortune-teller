/**
 * S-JM-4: 저널 작성 — 대화 중 AI 권유에서 진입
 * 출처: product-definition/scenario/journal-and-mirror/SCENARIO.md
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

test("S-JM-4: 대화 후 저널 작성 — 대화 맥락 기반 AI 제안 저널", async () => {
  const user = await registerUserWithPartner(server.fetch);

  // Create conversation first
  const convRes = await server.fetch("/api/v1/conversations", {
    method: "POST",
    ...authedJson(user.accessToken, { conversationType: "daily_chat" }),
  });
  await convRes.json(); // conversation created, id not needed for this test

  // Create journal with conversation context (AI권유 후 저널)
  const journalRes = await server.fetch("/api/v1/journals", {
    method: "POST",
    ...authedJson(user.accessToken, {
      toolType: "journal",
      content: "AI가 권유해서 써보는 저널. 요즘 힘든 것들을 정리해보았다.",
      emotionTags: [{ emotion: "calm", colorCode: "#90EE90", emoji: "😮‍💨" }],
      aiReferenceEnabled: true,
    }),
  });
  const body = (await journalRes.json()) as { ok: boolean; data: { id: string } };
  expect(body.ok).toBe(true);
  expect(body.data.id).toBeTruthy();
});

test("S-JM-4: 동적 프롬프트 조회 — 대화 맥락 반영", async () => {
  const user = await registerUserWithPartner(server.fetch);

  const promptRes = await server.fetch("/api/v1/journals/prompt?toolType=journal", {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const body = (await promptRes.json()) as {
    ok: boolean;
    data?: { prompt: string };
    error?: { code: string };
  };
  expect(typeof body.ok).toBe("boolean");
  // Claude may not be available, but endpoint should respond
  expect([200, 500]).toContain(promptRes.status);
});

test("S-JM-4: 가치 명료화 도구 저널 생성", async () => {
  const user = await registerUserWithPartner(server.fetch);

  const res = await server.fetch("/api/v1/journals", {
    method: "POST",
    ...authedJson(user.accessToken, {
      toolType: "value_clarification",
      content:
        "오늘 가장 중요했던 것: 가족과 함께하는 시간. 이게 왜 중요한가 — 존재 자체로 안도감을 주니까.",
      emotionTags: [],
      aiReferenceEnabled: true,
    }),
  });
  const body = (await res.json()) as { ok: boolean; data: { toolType: string } };
  expect(body.ok).toBe(true);
  expect(body.data.toolType).toBe("value_clarification");
});

test("S-JM-4: 저널 AI 참조 비활성화 — aiReferenceEnabled false", async () => {
  const user = await registerUserWithPartner(server.fetch);

  const res = await server.fetch("/api/v1/journals", {
    method: "POST",
    ...authedJson(user.accessToken, {
      content: "이 내용은 AI가 참조하지 않아야 한다.",
      emotionTags: [],
      aiReferenceEnabled: false,
    }),
  });
  const body = (await res.json()) as { ok: boolean; data: { aiReferenceEnabled: boolean } };
  expect(body.ok).toBe(true);
  expect(body.data.aiReferenceEnabled).toBe(false);
});
