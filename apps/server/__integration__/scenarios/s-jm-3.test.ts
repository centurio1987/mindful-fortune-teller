/**
 * S-JM-3: 메모리(사용자 맥락) 조회 및 삭제
 * 출처: product-definition/scenario/journal-mirror/SCENARIO.md
 */
import { afterEach, beforeEach, expect, test } from "bun:test";
import * as memoryRepo from "../../repositories/memory-repo";
import { authHeader, registerUserWithPartner } from "../helpers/seed";
import { type TestServer, createTestServer } from "../helpers/test-server";

let server: TestServer;

beforeEach(() => {
  server = createTestServer();
});

afterEach(() => {
  server.close();
});

test("S-JM-3: GET /memory — 초기 빈 메모리", async () => {
  const user = await registerUserWithPartner(server.fetch);

  const res = await server.fetch("/api/v1/memory", {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const body = (await res.json()) as { ok: boolean; data: { memories: unknown[] } };

  expect(body.ok).toBe(true);
  expect(body.data.memories).toHaveLength(0);
});

test("S-JM-3: GET /memory — 메모리 있으면 반환", async () => {
  const user = await registerUserWithPartner(server.fetch);

  // Directly create a memory via repo (simulating conversation-triggered memory)
  memoryRepo.create({
    id: crypto.randomUUID(),
    userId: user.userId,
    memoryType: "daily_context",
    category: "nowadays",
    content: "요즘 독서에 빠져 있음",
    sourceType: "conversation",
  });

  const res = await server.fetch("/api/v1/memory", {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const body = (await res.json()) as { ok: boolean; data: { memories: unknown[] } };

  expect(body.ok).toBe(true);
  expect(body.data.memories).toHaveLength(1);
});

test("S-JM-3: DELETE /memory/:id — 메모리 삭제", async () => {
  const user = await registerUserWithPartner(server.fetch);

  const memory = memoryRepo.create({
    id: crypto.randomUUID(),
    userId: user.userId,
    memoryType: "basic_info",
    category: "nickname",
    content: "별명: 달빛",
    sourceType: "user_direct",
  });

  const deleteRes = await server.fetch(`/api/v1/memory/${memory.id}`, {
    method: "DELETE",
    headers: authHeader(user.accessToken),
  });
  const deleteBody = (await deleteRes.json()) as { ok: boolean };
  expect(deleteBody.ok).toBe(true);

  // Verify deleted
  const listRes = await server.fetch("/api/v1/memory", {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const listBody = (await listRes.json()) as { data: { memories: unknown[] } };
  expect(listBody.data.memories).toHaveLength(0);
});

test("S-JM-3: DELETE 다른 사용자 메모리 → 403", async () => {
  const user1 = await registerUserWithPartner(server.fetch);
  const user2 = await registerUserWithPartner(server.fetch);

  const memory = memoryRepo.create({
    id: crypto.randomUUID(),
    userId: user1.userId,
    memoryType: "daily_context",
    category: "nowadays",
    content: "user1의 메모리",
    sourceType: "conversation",
  });

  const deleteRes = await server.fetch(`/api/v1/memory/${memory.id}`, {
    method: "DELETE",
    headers: authHeader(user2.accessToken),
  });
  const deleteBody = (await deleteRes.json()) as { ok: boolean; error: { code: string } };
  expect(deleteBody.ok).toBe(false);
  expect(deleteBody.error.code).toBe("AUTH_INVALID");
});
