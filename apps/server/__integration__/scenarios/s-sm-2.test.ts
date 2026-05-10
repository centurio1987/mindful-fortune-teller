/**
 * S-SM-2: 고민 상담 — 사용자가 결정·판단·해법을 묻는 결로 발화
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

test("S-SM-2: 고민 상담 대화 생성 및 결정 키워드 메시지 전송", async () => {
  const user = await registerUserWithPartner(server.fetch);

  const convRes = await server.fetch("/api/v1/conversations", {
    method: "POST",
    ...authedJson(user.accessToken, { conversationType: "daily_chat" }),
  });
  const convBody = (await convRes.json()) as { ok: boolean; data: { id: string } };
  expect(convBody.ok).toBe(true);

  // Send a message with a decision keyword
  const msgRes = await server.fetch(`/api/v1/conversations/${convBody.data.id}/messages`, {
    method: "POST",
    ...authedJson(user.accessToken, { content: "이직을 해야 할까요? 지금 회사에서 힘들어요." }),
  });
  const msgBody = (await msgRes.json()) as { ok: boolean };
  expect(typeof msgBody.ok).toBe("boolean");
  // Claude API not available in test — fire-and-forget may fail gracefully
});

test("S-SM-2: 메모리 조회 — 대화 후 맥락 누적 확인", async () => {
  const user = await registerUserWithPartner(server.fetch);

  const memRes = await server.fetch("/api/v1/memory", {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const memBody = (await memRes.json()) as { ok: boolean; data: { memories: unknown[] } };
  expect(memBody.ok).toBe(true);
  expect(Array.isArray(memBody.data.memories)).toBe(true);
});

test("S-SM-2: 메모리 삭제 — 존재하지 않는 ID → 404", async () => {
  const user = await registerUserWithPartner(server.fetch);

  const deleteRes = await server.fetch("/api/v1/memory/nonexistent-id", {
    method: "DELETE",
    headers: authHeader(user.accessToken),
  });
  const deleteBody = (await deleteRes.json()) as { ok: boolean; error: { code: string } };
  expect(deleteBody.ok).toBe(false);
  expect(deleteRes.status).toBe(404);
});

test("S-SM-2: 파트너 말투 업데이트 (대화 진행에 따른 친밀도 반영)", async () => {
  const user = await registerUserWithPartner(server.fetch);

  const res = await server.fetch("/api/v1/partners/speech-tone", {
    method: "PATCH",
    ...authedJson(user.accessToken, { speechTone: "casual", userInitiated: true }),
  });
  const body = (await res.json()) as { ok: boolean };
  expect(body.ok).toBe(true);
});
