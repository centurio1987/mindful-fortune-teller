/**
 * E2E: S-SD-2 — 두루마리 챕터 목록 조회
 * Scenario: product-definition/scenario/scroll-of-destiny/SCENARIO.md
 * Pages: P026 (chapters page)
 * ADR: GET /scroll returns data: null or scroll object directly (not { scroll: {...} })
 */
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { authHeader, registerUserWithPartner } from "../helpers";
import { type TestServer, createTestServer } from "../helpers";

let server: TestServer;

beforeEach(() => {
  server = createTestServer();
});

afterEach(() => {
  server.close();
});

describe("S-SD-2: 두루마리 챕터 목록 E2E", () => {
  test("S-SD-2.1: 두루마리 조회 — ok:true 응답", async () => {
    const user = await registerUserWithPartner(server.fetch);

    const res = await server.fetch("/api/v1/scroll", {
      headers: authHeader(user.accessToken),
    });
    const body = (await res.json()) as { ok: boolean; data: unknown };
    expect(res.status).toBe(200);
    expect(body.ok).toBe(true);
    // data is null initially (scroll not yet created via trigger)
    // or the scroll object directly if created
    expect(body.data === null || typeof body.data === "object").toBe(true);
  });

  test("S-SD-2.2: 특정 챕터 조회 — 없을 때 404", async () => {
    const user = await registerUserWithPartner(server.fetch);

    const res = await server.fetch("/api/v1/scroll/chapters/nonexistent-chapter-id", {
      headers: authHeader(user.accessToken),
    });
    expect(res.status).toBe(404);
  });

  test("S-SD-2.3: 인증 없이 챕터 조회 — 401", async () => {
    const res = await server.fetch("/api/v1/scroll/chapters/some-id");
    expect(res.status).toBe(401);
  });
});
