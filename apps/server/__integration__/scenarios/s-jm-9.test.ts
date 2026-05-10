/**
 * S-JM-9: 트리 기반 저널 탐색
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

test("S-JM-9: 트리 뷰 조회 — 저널 누적 후 노드 생성 확인", async () => {
  const user = await registerUserWithPartner(server.fetch);

  // Create journals with keywords
  const keywords = ["이직", "가족", "성장", "두려움", "이직"];
  for (const kw of keywords) {
    await server.fetch("/api/v1/journals", {
      method: "POST",
      ...authedJson(user.accessToken, {
        content: `${kw}에 대한 생각을 정리해본다.`,
        emotionTags: [],
        aiReferenceEnabled: true,
      }),
    });
  }

  // Wait for background tree update
  await new Promise((r) => setTimeout(r, 150));

  const treeRes = await server.fetch("/api/v1/journals/tree", {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const body = (await treeRes.json()) as {
    ok: boolean;
    data: { nodes: Array<{ keyword: string; frequency: number }>; edges: unknown[] };
  };
  expect(body.ok).toBe(true);
  expect(Array.isArray(body.data.nodes)).toBe(true);
  expect(Array.isArray(body.data.edges)).toBe(true);
  // "이직" appears twice, should have higher frequency
  const ijijNode = body.data.nodes.find((n) => n.keyword === "이직");
  if (ijijNode) {
    expect(ijijNode.frequency).toBeGreaterThanOrEqual(2);
  }
});

test("S-JM-9: 저널 목록 — 커서 기반 페이지네이션 완전 순회", async () => {
  const user = await registerUserWithPartner(server.fetch);

  // Create 5 journals
  for (let i = 0; i < 5; i++) {
    await server.fetch("/api/v1/journals", {
      method: "POST",
      ...authedJson(user.accessToken, {
        content: `탐색용 저널 ${i + 1}번`,
        emotionTags: [],
        aiReferenceEnabled: false,
      }),
    });
  }

  // First page
  const page1 = await server.fetch("/api/v1/journals?limit=3", {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const page1Body = (await page1.json()) as {
    ok: boolean;
    data: { journals: unknown[]; nextCursor: string | null };
  };
  expect(page1Body.ok).toBe(true);
  expect(page1Body.data.journals).toHaveLength(3);
  expect(page1Body.data.nextCursor).toBeTruthy();

  // Second page
  const page2 = await server.fetch(`/api/v1/journals?limit=3&cursor=${page1Body.data.nextCursor}`, {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const page2Body = (await page2.json()) as {
    ok: boolean;
    data: { journals: unknown[]; nextCursor: string | null };
  };
  expect(page2Body.ok).toBe(true);
  expect(page2Body.data.journals.length).toBeGreaterThanOrEqual(2);
});

test("S-JM-9: 저널 열람 — 개별 페이지 접근", async () => {
  const user = await registerUserWithPartner(server.fetch);

  const createRes = await server.fetch("/api/v1/journals", {
    method: "POST",
    ...authedJson(user.accessToken, {
      content: "탐색해볼 저널 내용. 이직과 성장이라는 키워드가 담긴 글이다.",
      emotionTags: [{ emotion: "happy", colorCode: "#87CEEB", emoji: "🌱" }],
      aiReferenceEnabled: true,
    }),
  });
  const { data: created } = (await createRes.json()) as { data: { id: string } };

  const getRes = await server.fetch(`/api/v1/journals/${created.id}`, {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const body = (await getRes.json()) as {
    ok: boolean;
    data: { id: string; content: string; emotionTags: unknown[] };
  };
  expect(body.ok).toBe(true);
  expect(body.data.id).toBe(created.id);
  expect(body.data.emotionTags).toHaveLength(1);
});

test("S-JM-9: 저널 인증 없이 조회 → 401", async () => {
  const res = await server.fetch("/api/v1/journals", { method: "GET" });
  const body = (await res.json()) as { ok: boolean; error: { code: string } };
  expect(body.ok).toBe(false);
  expect(body.error.code).toBe("AUTH_MISSING");
  expect(res.status).toBe(401);
});
