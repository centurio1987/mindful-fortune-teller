/**
 * E2E: S-JM-8 — 거울 태그 확인 (user confirmation of AI-suggested tags)
 * Scenario: product-definition/scenario/journal-and-mirror/SCENARIO.md
 */
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { authedJson, registerUser } from "../helpers";
import { type TestServer, createTestServer } from "../helpers";

let server: TestServer;

beforeEach(() => {
  server = createTestServer();
});

afterEach(() => {
  server.close();
});

describe("S-JM-8: 거울 태그 확인 E2E", () => {
  test("S-JM-8.1: AI 제안 태그 확인", async () => {
    const user = await registerUser(server.fetch);

    // Add a tag as AI suggestion
    const addRes = await server.fetch("/api/v1/mirror/tags", {
      method: "POST",
      ...authedJson(user.accessToken, {
        area: "nowadays",
        content: "직장 스트레스",
        sourceType: "ai_suggestion",
      }),
    });
    const addBody = (await addRes.json()) as { data: { tag: { id: string } } };
    const tagId = addBody.data.tag.id;

    // Confirm the tag
    const confirmRes = await server.fetch(`/api/v1/mirror/tags/${tagId}/confirm`, {
      method: "POST",
      ...authedJson(user.accessToken),
    });
    const confirmBody = (await confirmRes.json()) as { ok: boolean };
    expect(confirmRes.status).toBe(200);
    expect(confirmBody.ok).toBe(true);
  });

  test("S-JM-8.2: 거울 메타데이터 업데이트 (nickname)", async () => {
    const user = await registerUser(server.fetch);

    const res = await server.fetch("/api/v1/mirror", {
      method: "PATCH",
      ...authedJson(user.accessToken, { nickname: "나의 별명" }),
    });
    const body = (await res.json()) as { ok: boolean };
    expect(res.status).toBe(200);
    expect(body.ok).toBe(true);
  });
});
