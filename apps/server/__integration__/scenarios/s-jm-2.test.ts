/**
 * S-JM-2: 거울 (자아상) 영역 태그 관리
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

test("S-JM-2: GET /mirror — 처음 조회 시 빈 거울 생성", async () => {
  const user = await registerUserWithPartner(server.fetch);

  const res = await server.fetch("/api/v1/mirror", {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const body = (await res.json()) as {
    ok: boolean;
    data: { id: string; clarityScore: number; tags: unknown[] };
  };

  expect(body.ok).toBe(true);
  expect(body.data.id).toBeTruthy();
  expect(body.data.clarityScore).toBe(0);
  expect(body.data.tags).toHaveLength(0);
});

test("S-JM-2: POST /mirror/tags — 태그 추가", async () => {
  const user = await registerUserWithPartner(server.fetch);

  const res = await server.fetch("/api/v1/mirror/tags", {
    method: "POST",
    ...authedJson(user.accessToken, {
      area: "important_people",
      content: "가장 친한 친구",
      sourceType: "user_direct",
    }),
  });
  const body = (await res.json()) as { ok: boolean; data: { tag: { id: string; area: string } } };

  expect(body.ok).toBe(true);
  expect(body.data.tag.area).toBe("important_people");
  expect(body.data.tag.id).toBeTruthy();
  expect(res.status).toBe(201);
});

test("S-JM-2: 태그 추가 후 거울 조회 시 포함됨", async () => {
  const user = await registerUserWithPartner(server.fetch);

  await server.fetch("/api/v1/mirror/tags", {
    method: "POST",
    ...authedJson(user.accessToken, {
      area: "life_scene",
      content: "첫 해외여행",
    }),
  });

  const mirrorRes = await server.fetch("/api/v1/mirror", {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const mirrorBody = (await mirrorRes.json()) as {
    ok: boolean;
    data: { tags: unknown[]; clarityScore: number };
  };

  expect(mirrorBody.data.tags).toHaveLength(1);
  expect(mirrorBody.data.clarityScore).toBeGreaterThan(0);
});

test("S-JM-2: 태그 삭제 후 거울에서 제거됨", async () => {
  const user = await registerUserWithPartner(server.fetch);

  const addRes = await server.fetch("/api/v1/mirror/tags", {
    method: "POST",
    ...authedJson(user.accessToken, { area: "compass", content: "용기" }),
  });
  const {
    data: { tag },
  } = (await addRes.json()) as { data: { tag: { id: string } } };

  await server.fetch(`/api/v1/mirror/tags/${tag.id}`, {
    method: "DELETE",
    headers: authHeader(user.accessToken),
  });

  const mirrorRes = await server.fetch("/api/v1/mirror", {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const mirrorBody = (await mirrorRes.json()) as { data: { tags: unknown[] } };

  expect(mirrorBody.data.tags).toHaveLength(0);
});

test("S-JM-2: PATCH /mirror — nickname과 selfIntroduction 수정", async () => {
  const user = await registerUserWithPartner(server.fetch);

  const res = await server.fetch("/api/v1/mirror", {
    method: "PATCH",
    ...authedJson(user.accessToken, {
      nickname: "달빛",
      selfIntroduction: "조용히 성장하는 사람",
    }),
  });
  const body = (await res.json()) as {
    ok: boolean;
    data: { nickname: string; selfIntroduction: string };
  };

  expect(body.ok).toBe(true);
  expect(body.data.nickname).toBe("달빛");
  expect(body.data.selfIntroduction).toBe("조용히 성장하는 사람");
});
