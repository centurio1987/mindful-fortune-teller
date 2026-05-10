/**
 * S-JM-1: 저널 작성 및 감정 팔레트 태깅
 * 출처: product-definition/scenario/journal-mirror/SCENARIO.md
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

test("S-JM-1: 저널 생성 → 감정 태그 포함 → 조회", async () => {
  const user = await registerUserWithPartner(server.fetch);

  // Create journal with emotion tags
  const createRes = await server.fetch("/api/v1/journals", {
    method: "POST",
    ...authedJson(user.accessToken, {
      toolType: "journal",
      content: "오늘 하루 참 좋은 날이었다. 친구와 카페에서 이야기를 나눴다.",
      emotionTags: [
        { emotion: "happy", colorCode: "#FFD700", emoji: "😊" },
        { emotion: "calm", colorCode: "#90EE90", emoji: "🌿" },
      ],
      aiReferenceEnabled: true,
    }),
  });
  const createBody = (await createRes.json()) as {
    ok: boolean;
    data: { id: string; emotionTags: unknown[] };
  };

  expect(createBody.ok).toBe(true);
  expect(createBody.data.id).toBeTruthy();
  expect(createBody.data.emotionTags).toHaveLength(2);
  expect(createRes.status).toBe(201);

  // Retrieve by ID
  const getRes = await server.fetch(`/api/v1/journals/${createBody.data.id}`, {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const getBody = (await getRes.json()) as { ok: boolean; data: { id: string; content: string } };

  expect(getBody.ok).toBe(true);
  expect(getBody.data.content).toBe("오늘 하루 참 좋은 날이었다. 친구와 카페에서 이야기를 나눴다.");
});

test("S-JM-1: 저널 목록 조회 — cursor pagination", async () => {
  const user = await registerUserWithPartner(server.fetch);

  // Create 3 journals
  for (let i = 0; i < 3; i++) {
    await server.fetch("/api/v1/journals", {
      method: "POST",
      ...authedJson(user.accessToken, {
        content: `저널 ${i + 1}번`,
        emotionTags: [],
        aiReferenceEnabled: false,
      }),
    });
  }

  const listRes = await server.fetch("/api/v1/journals?limit=2", {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const listBody = (await listRes.json()) as {
    ok: boolean;
    data: { journals: unknown[]; nextCursor: string | null };
  };

  expect(listBody.ok).toBe(true);
  expect(listBody.data.journals).toHaveLength(2);
  expect(listBody.data.nextCursor).toBeTruthy();
});

test("S-JM-1: 저널 수정 — 감정 태그 교체", async () => {
  const user = await registerUserWithPartner(server.fetch);

  const createRes = await server.fetch("/api/v1/journals", {
    method: "POST",
    ...authedJson(user.accessToken, {
      content: "원본 내용",
      emotionTags: [{ emotion: "sad", colorCode: "#4169E1", emoji: "😢" }],
      aiReferenceEnabled: true,
    }),
  });
  const { data: created } = (await createRes.json()) as { data: { id: string } };

  const updateRes = await server.fetch(`/api/v1/journals/${created.id}`, {
    method: "PATCH",
    ...authedJson(user.accessToken, {
      content: "수정된 내용",
      emotionTags: [{ emotion: "happy", colorCode: "#FFD700", emoji: "😊" }],
    }),
  });
  const updateBody = (await updateRes.json()) as {
    ok: boolean;
    data: { content: string; emotionTags: Array<{ emotion: string }> };
  };

  expect(updateBody.ok).toBe(true);
  expect(updateBody.data.content).toBe("수정된 내용");
  expect(updateBody.data.emotionTags[0]?.emotion).toBe("happy");
});

test("S-JM-1: 저널 삭제 → 재조회 시 404", async () => {
  const user = await registerUserWithPartner(server.fetch);

  const createRes = await server.fetch("/api/v1/journals", {
    method: "POST",
    ...authedJson(user.accessToken, {
      content: "삭제될 저널",
      emotionTags: [],
      aiReferenceEnabled: false,
    }),
  });
  const { data: created } = (await createRes.json()) as { data: { id: string } };

  await server.fetch(`/api/v1/journals/${created.id}`, {
    method: "DELETE",
    headers: authHeader(user.accessToken),
  });

  const getRes = await server.fetch(`/api/v1/journals/${created.id}`, {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const getBody = (await getRes.json()) as { ok: boolean; error: { code: string } };

  expect(getBody.ok).toBe(false);
  expect(getBody.error.code).toBe("JOURNAL_NOT_FOUND");
  expect(getRes.status).toBe(404);
});

test("S-JM-1: 다른 사용자 저널 접근 → 403", async () => {
  const user1 = await registerUserWithPartner(server.fetch);
  const user2 = await registerUserWithPartner(server.fetch);

  const createRes = await server.fetch("/api/v1/journals", {
    method: "POST",
    ...authedJson(user1.accessToken, {
      content: "user1의 저널",
      emotionTags: [],
      aiReferenceEnabled: false,
    }),
  });
  const { data: created } = (await createRes.json()) as { data: { id: string } };

  const getRes = await server.fetch(`/api/v1/journals/${created.id}`, {
    method: "GET",
    headers: authHeader(user2.accessToken),
  });
  const getBody = (await getRes.json()) as { ok: boolean; error: { code: string } };

  expect(getBody.ok).toBe(false);
  expect(getBody.error.code).toBe("AUTH_INVALID");
  expect(getRes.status).toBe(403);
});
