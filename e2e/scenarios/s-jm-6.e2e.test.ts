/**
 * E2E: S-JM-6 — 거울 초기화 및 조회 (Mirror init & view)
 * Scenario: product-definition/scenario/journal-and-mirror/SCENARIO.md
 * Pages: P006 (mirror init), P023 (mirror view)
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

describe("S-JM-6: 거울 초기화 및 조회 E2E", () => {
  test("S-JM-6.1: 거울 조회 (초기 상태) — tags 배열", async () => {
    const user = await registerUser(server.fetch);

    const res = await server.fetch("/api/v1/mirror", {
      headers: authHeader(user.accessToken),
    });
    // Mirror data is at data.tags (not data.mirror.tags)
    const body = (await res.json()) as {
      ok: boolean;
      data: { tags: unknown[] };
    };
    expect(res.status).toBe(200);
    expect(body.ok).toBe(true);
    expect(Array.isArray(body.data.tags)).toBe(true);
  });

  test("S-JM-6.2: 거울 태그 추가 (life_scene 영역)", async () => {
    const user = await registerUser(server.fetch);

    const res = await server.fetch("/api/v1/mirror/tags", {
      method: "POST",
      ...authedJson(user.accessToken, {
        area: "life_scene",
        content: "바다 근처 작은 카페",
        sourceType: "user_direct",
      }),
    });
    const body = (await res.json()) as { ok: boolean };
    expect(res.status).toBe(201);
    expect(body.ok).toBe(true);
  });

  test("S-JM-6.3: 거울 태그 추가 후 목록에 반영", async () => {
    const user = await registerUser(server.fetch);

    await server.fetch("/api/v1/mirror/tags", {
      method: "POST",
      ...authedJson(user.accessToken, {
        area: "compass",
        content: "자유로운 삶",
        sourceType: "user_direct",
      }),
    });

    const mirrorRes = await server.fetch("/api/v1/mirror", {
      headers: authHeader(user.accessToken),
    });
    const mirrorBody = (await mirrorRes.json()) as {
      data: { tags: Array<{ content: string }> };
    };
    expect(mirrorBody.data.tags.some((t) => t.content === "자유로운 삶")).toBe(true);
  });

  test("S-JM-6.4: 인증 없이 거울 조회 — 401", async () => {
    const res = await server.fetch("/api/v1/mirror");
    expect(res.status).toBe(401);
  });
});
