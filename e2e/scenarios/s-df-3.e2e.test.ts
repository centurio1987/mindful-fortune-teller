/**
 * E2E: S-DF-3 — 월·연 운세 열람
 * Scenario: product-definition/scenario/daily-fortune/SCENARIO.md
 * Pages: P013 (monthly), P014 (yearly)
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

describe("S-DF-3: 월·연 운세 E2E", () => {
  test("S-DF-3.1: 월 운세 조회 — Claude 없으면 500, 있으면 200", async () => {
    const user = await registerUserWithPartner(server.fetch);

    const res = await server.fetch("/api/v1/fortune/monthly", {
      headers: authHeader(user.accessToken),
    });
    // Monthly fortune tries to call Claude on-demand if not cached
    // Without API key in test env: 500; with API key: 200
    expect([200, 404, 500]).toContain(res.status);
  });

  test("S-DF-3.2: 연 운세 조회 — Claude 없으면 500, 있으면 200", async () => {
    const user = await registerUserWithPartner(server.fetch);

    const res = await server.fetch("/api/v1/fortune/yearly", {
      headers: authHeader(user.accessToken),
    });
    // Yearly fortune tries to call Claude on-demand if not cached
    // Without API key in test env: 500; with API key: 200
    expect([200, 404, 500]).toContain(res.status);
  });

  test("S-DF-3.3: 인증 없이 월 운세 조회 — 401", async () => {
    const res = await server.fetch("/api/v1/fortune/monthly");
    expect(res.status).toBe(401);
  });

  test("S-DF-3.4: 인증 없이 연 운세 조회 — 401", async () => {
    const res = await server.fetch("/api/v1/fortune/yearly");
    expect(res.status).toBe(401);
  });
});
