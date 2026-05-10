/**
 * S-JM-5: 저널 작성 — 사용자가 대화 일부를 옮기기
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

test("S-JM-5: 사용자 발화만 씨앗으로 저널 작성 (사용자 자신의 표현 보존)", async () => {
  const user = await registerUserWithPartner(server.fetch);

  // User's own utterance as journal seed
  const res = await server.fetch("/api/v1/journals", {
    method: "POST",
    ...authedJson(user.accessToken, {
      toolType: "journal",
      content: "엄마의 조용한 등이 생각났다. 그 장면이 왜 이렇게 마음에 남는지.",
      emotionTags: [{ emotion: "calm", colorCode: "#DDA0DD", emoji: "🌸" }],
      aiReferenceEnabled: true,
    }),
  });
  const body = (await res.json()) as { ok: boolean; data: { id: string; content: string } };
  expect(body.ok).toBe(true);
  // User's content preserved exactly
  expect(body.data.content).toBe("엄마의 조용한 등이 생각났다. 그 장면이 왜 이렇게 마음에 남는지.");
});

test("S-JM-5: 저널 작성 후 목록에서 확인", async () => {
  const user = await registerUserWithPartner(server.fetch);

  await server.fetch("/api/v1/journals", {
    method: "POST",
    ...authedJson(user.accessToken, {
      content: "대화에서 옮겨온 내용 1",
      emotionTags: [],
      aiReferenceEnabled: true,
    }),
  });
  await server.fetch("/api/v1/journals", {
    method: "POST",
    ...authedJson(user.accessToken, {
      content: "대화에서 옮겨온 내용 2",
      emotionTags: [],
      aiReferenceEnabled: true,
    }),
  });

  const listRes = await server.fetch("/api/v1/journals", {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const body = (await listRes.json()) as { ok: boolean; data: { journals: unknown[] } };
  expect(body.ok).toBe(true);
  expect(body.data.journals.length).toBeGreaterThanOrEqual(2);
});

test("S-JM-5: 저널 완료 후 키워드 트리 확인", async () => {
  const user = await registerUserWithPartner(server.fetch);

  await server.fetch("/api/v1/journals", {
    method: "POST",
    ...authedJson(user.accessToken, {
      content: "이직 결정에 대한 두려움과 설렘이 공존하는 오늘",
      emotionTags: [],
      aiReferenceEnabled: true,
    }),
  });

  // Small delay for background tree update
  await new Promise((r) => setTimeout(r, 100));

  const treeRes = await server.fetch("/api/v1/journals/tree", {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const body = (await treeRes.json()) as { ok: boolean; data: { nodes: unknown[] } };
  expect(body.ok).toBe(true);
  expect(Array.isArray(body.data.nodes)).toBe(true);
});

test("S-JM-5: 다른 사용자가 저널 삭제 시도 → 403", async () => {
  const user1 = await registerUserWithPartner(server.fetch);
  const user2 = await registerUserWithPartner(server.fetch);

  const createRes = await server.fetch("/api/v1/journals", {
    method: "POST",
    ...authedJson(user1.accessToken, {
      content: "user1의 비공개 생각",
      emotionTags: [],
      aiReferenceEnabled: false,
    }),
  });
  const { data: created } = (await createRes.json()) as { data: { id: string } };

  const deleteRes = await server.fetch(`/api/v1/journals/${created.id}`, {
    method: "DELETE",
    headers: authHeader(user2.accessToken),
  });
  const body = (await deleteRes.json()) as { ok: boolean; error: { code: string } };
  expect(body.ok).toBe(false);
  expect(deleteRes.status).toBe(403);
});
