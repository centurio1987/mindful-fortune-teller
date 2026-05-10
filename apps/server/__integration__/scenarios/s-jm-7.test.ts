/**
 * S-JM-7: 거울 편집 — 사용자 직접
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

test("S-JM-7: 거울 조회 — 5영역 초기 상태 확인", async () => {
  const user = await registerUserWithPartner(server.fetch);

  const res = await server.fetch("/api/v1/mirror", {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const body = (await res.json()) as {
    ok: boolean;
    data: {
      nickname: string | null;
      selfIntroduction: string | null;
      clarityScore: number;
      tags: unknown[];
    };
  };
  expect(body.ok).toBe(true);
  expect(body.data.clarityScore).toBeGreaterThanOrEqual(0);
  expect(Array.isArray(body.data.tags)).toBe(true);
});

test("S-JM-7: 거울 기본 정보 수정 — 호칭 및 자기소개", async () => {
  const user = await registerUserWithPartner(server.fetch);

  const res = await server.fetch("/api/v1/mirror", {
    method: "PATCH",
    ...authedJson(user.accessToken, {
      nickname: "봄이",
      selfIntroduction: "매일 조금씩 성장하고 싶은 사람",
    }),
  });
  const body = (await res.json()) as {
    ok: boolean;
    data: { nickname: string; selfIntroduction: string };
  };
  expect(body.ok).toBe(true);
  expect(body.data.nickname).toBe("봄이");
  expect(body.data.selfIntroduction).toBe("매일 조금씩 성장하고 싶은 사람");
});

test("S-JM-7: 거울 태그 추가 — 인생의 장면 영역", async () => {
  const user = await registerUserWithPartner(server.fetch);

  const res = await server.fetch("/api/v1/mirror/tags", {
    method: "POST",
    ...authedJson(user.accessToken, {
      area: "life_scene",
      content: "엄마의 조용한 등",
      sourceType: "user_direct",
    }),
  });
  const body = (await res.json()) as {
    ok: boolean;
    data: { tag: { id: string; area: string; userConfirmed: boolean } };
  };
  expect(body.ok).toBe(true);
  expect(body.data.tag.area).toBe("life_scene");
  expect(body.data.tag.userConfirmed).toBe(true); // user_direct is auto-confirmed
});

test("S-JM-7: 거울 태그 삭제", async () => {
  const user = await registerUserWithPartner(server.fetch);

  // Add tag first
  const addRes = await server.fetch("/api/v1/mirror/tags", {
    method: "POST",
    ...authedJson(user.accessToken, {
      area: "compass",
      content: "진정성",
      sourceType: "user_direct",
    }),
  });
  const { data: tagData } = (await addRes.json()) as { data: { tag: { id: string } } };
  const tag = tagData.tag;

  // Delete tag
  const deleteRes = await server.fetch(`/api/v1/mirror/tags/${tag.id}`, {
    method: "DELETE",
    headers: authHeader(user.accessToken),
  });
  const deleteBody = (await deleteRes.json()) as { ok: boolean };
  expect(deleteBody.ok).toBe(true);

  // Verify removed — mirror tags should not include it
  const mirrorRes = await server.fetch("/api/v1/mirror", {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const mirrorBody = (await mirrorRes.json()) as { data: { tags: Array<{ id: string }> } };
  const tagIds = mirrorBody.data.tags.map((t) => t.id);
  expect(tagIds).not.toContain(tag.id);
});

test("S-JM-7: 거울 태그 확인 (AI 제안 → 사용자 컨펌)", async () => {
  const user = await registerUserWithPartner(server.fetch);

  // Add AI suggestion tag (not confirmed)
  const addRes = await server.fetch("/api/v1/mirror/tags", {
    method: "POST",
    ...authedJson(user.accessToken, {
      area: "important_people",
      content: "반복적으로 언급되는 친구 A",
      sourceType: "ai_suggestion",
    }),
  });
  const { data: tagData2 } = (await addRes.json()) as {
    data: { tag: { id: string; userConfirmed: boolean } };
  };
  const tag = tagData2.tag;
  expect(tag.userConfirmed).toBe(false); // ai_suggestion not auto-confirmed

  // Confirm tag
  const confirmRes = await server.fetch(`/api/v1/mirror/tags/${tag.id}/confirm`, {
    method: "POST",
    headers: authHeader(user.accessToken),
  });
  const confirmBody = (await confirmRes.json()) as {
    ok: boolean;
    data: { tag: { userConfirmed: boolean } };
  };
  expect(confirmBody.ok).toBe(true);
  expect(confirmBody.data.tag.userConfirmed).toBe(true);
});
