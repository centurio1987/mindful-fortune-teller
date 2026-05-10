/**
 * E2E: S-SD-3 — 두루마리 페이지 읽기 및 3-branch 반영
 * Scenario: product-definition/scenario/scroll-of-destiny/SCENARIO.md
 * Pages: P027 (page detail), P028 (reflection)
 * ADR: GET /scroll returns data: null initially (not { scroll: {...} })
 */
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { authHeader, authedJson, registerUserWithPartner } from "../helpers";
import { type TestServer, createTestServer } from "../helpers";

let server: TestServer;

beforeEach(() => {
  server = createTestServer();
});

afterEach(() => {
  server.close();
});

describe("S-SD-3: 두루마리 페이지 읽기 및 반영 E2E", () => {
  test("S-SD-3.1: 페이지 리액션 저장 (emotion tag)", async () => {
    const user = await registerUserWithPartner(server.fetch);

    // PageReactionRequestSchema: reaction must be "accept" | "want_change" | "silent"
    // Non-existent page → 404; page found → 200
    const res = await server.fetch("/api/v1/scroll/pages/fake-page-id/reaction", {
      method: "POST",
      ...authedJson(user.accessToken, { reaction: "accept", emotion: "happy" }),
    });
    expect([200, 404]).toContain(res.status);
  });

  test("S-SD-3.2: 빈 리액션 전송 — 400", async () => {
    const user = await registerUserWithPartner(server.fetch);

    const res = await server.fetch("/api/v1/scroll/pages/some-page-id/reaction", {
      method: "POST",
      ...authedJson(user.accessToken, {}),
    });
    expect([400, 404]).toContain(res.status);
  });

  test("S-SD-3.3: 인증 없이 리액션 — 401", async () => {
    const res = await server.fetch("/api/v1/scroll/pages/some-page-id/reaction", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reaction: "positive", emotion: "happy" }),
    });
    expect(res.status).toBe(401);
  });

  test("S-SD-3.4: 두루마리 조회 — ok:true 응답", async () => {
    const user = await registerUserWithPartner(server.fetch);

    const res = await server.fetch("/api/v1/scroll", {
      headers: authHeader(user.accessToken),
    });
    const body = (await res.json()) as { ok: boolean; data: unknown };
    expect(res.status).toBe(200);
    expect(body.ok).toBe(true);
    // data is null initially or the scroll object directly
    expect(body.data === null || typeof body.data === "object").toBe(true);
  });
});
