/**
 * E2E: S-JM-7 — 거울 편집 (Mirror edit — add/remove tags)
 * Scenario: product-definition/scenario/journal-and-mirror/SCENARIO.md
 * Pages: P024 (mirror edit)
 * ADR: life_scene and compass have priority placement
 */
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { authHeader, authedJson, registerUser } from "../helpers";
import { type TestServer, createTestServer } from "../helpers";

let server: TestServer;

beforeEach(() => {
  server = createTestServer();
});

afterEach(() => {
  server.close();
});

describe("S-JM-7: 거울 편집 E2E", () => {
  test("S-JM-7.1: 태그 추가 → 삭제 완전 흐름", async () => {
    const user = await registerUser(server.fetch);

    // Add tag — response: data.tag.id
    const addRes = await server.fetch("/api/v1/mirror/tags", {
      method: "POST",
      ...authedJson(user.accessToken, {
        area: "important_people",
        content: "친한 친구",
        sourceType: "user_direct",
      }),
    });
    const addBody = (await addRes.json()) as { ok: boolean; data: { tag: { id: string } } };
    expect(addRes.status).toBe(201);
    const tagId = addBody.data.tag.id;

    // Remove tag
    const delRes = await server.fetch(`/api/v1/mirror/tags/${tagId}`, {
      method: "DELETE",
      headers: authHeader(user.accessToken),
    });
    expect(delRes.status).toBe(200);

    // Confirm tag is gone
    const mirrorRes = await server.fetch("/api/v1/mirror", {
      headers: authHeader(user.accessToken),
    });
    const mirrorBody = (await mirrorRes.json()) as {
      data: { tags: Array<{ id: string }> };
    };
    expect(mirrorBody.data.tags.some((t) => t.id === tagId)).toBe(false);
  });

  test("S-JM-7.2: 4개 영역에 태그 추가", async () => {
    const user = await registerUser(server.fetch);
    const areas = ["important_people", "life_scene", "compass", "nowadays"];

    for (const area of areas) {
      const res = await server.fetch("/api/v1/mirror/tags", {
        method: "POST",
        ...authedJson(user.accessToken, {
          area,
          content: `${area} 태그`,
          sourceType: "user_direct",
        }),
      });
      expect(res.status).toBe(201);
    }

    const mirrorRes = await server.fetch("/api/v1/mirror", {
      headers: authHeader(user.accessToken),
    });
    const mirrorBody = (await mirrorRes.json()) as {
      data: { tags: unknown[] };
    };
    expect(mirrorBody.data.tags.length).toBe(4);
  });
});
