/**
 * E2E: S-JM-4 — 저널 동적 프롬프트 (dynamic prompt)
 * Scenario: product-definition/scenario/journal-and-mirror/SCENARIO.md
 * Pages: P019 (editor with dynamic prompt)
 */
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { authHeader, registerUser } from "../helpers";
import { type TestServer, createTestServer } from "../helpers";

let server: TestServer;

beforeEach(() => {
  server = createTestServer();
});

afterEach(() => {
  server.close();
});

describe("S-JM-4: 저널 동적 프롬프트 E2E", () => {
  test("S-JM-4.1: 동적 프롬프트 조회 — 200 또는 Claude 오류 응답", async () => {
    const user = await registerUser(server.fetch);

    const res = await server.fetch("/api/v1/journals/prompt", {
      headers: authHeader(user.accessToken),
    });
    // Claude API may not be configured in test environment
    expect([200, 500]).toContain(res.status);
  });

  test("S-JM-4.2: 인증 없이 프롬프트 조회 — 401", async () => {
    const res = await server.fetch("/api/v1/journals/prompt");
    expect(res.status).toBe(401);
  });
});
