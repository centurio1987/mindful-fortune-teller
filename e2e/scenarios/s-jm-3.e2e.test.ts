/**
 * E2E: S-JM-3 — 저널 키워드 트리 (keyword tree)
 * Scenario: product-definition/scenario/journal-and-mirror/SCENARIO.md
 * Pages: P021 (keyword tree)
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

describe("S-JM-3: 저널 키워드 트리 E2E", () => {
  test("S-JM-3.1: 키워드 트리 조회 (빈 상태)", async () => {
    const user = await registerUser(server.fetch);

    const res = await server.fetch("/api/v1/journals/tree", {
      headers: authHeader(user.accessToken),
    });
    const body = (await res.json()) as {
      ok: boolean;
      data: { nodes: unknown[]; edges: unknown[] };
    };
    expect(res.status).toBe(200);
    expect(body.ok).toBe(true);
    expect(Array.isArray(body.data.nodes)).toBe(true);
  });

  test("S-JM-3.2: 저널 여러 개 생성 후 트리 조회", async () => {
    const user = await registerUser(server.fetch);

    // Create multiple journals
    await Promise.all([
      server.fetch("/api/v1/journals", {
        method: "POST",
        ...authedJson(user.accessToken, { content: "오늘 산책을 했다", toolType: "journal" }),
      }),
      server.fetch("/api/v1/journals", {
        method: "POST",
        ...authedJson(user.accessToken, { content: "산책이 즐거웠다", toolType: "journal" }),
      }),
    ]);

    const treeRes = await server.fetch("/api/v1/journals/tree", {
      headers: authHeader(user.accessToken),
    });
    const treeBody = (await treeRes.json()) as { ok: boolean };
    expect(treeRes.status).toBe(200);
    expect(treeBody.ok).toBe(true);
  });

  test("S-JM-3.3: 인증 없이 트리 조회 — 401", async () => {
    const res = await server.fetch("/api/v1/journals/tree");
    expect(res.status).toBe(401);
  });
});
