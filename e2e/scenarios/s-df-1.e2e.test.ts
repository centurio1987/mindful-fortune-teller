/**
 * E2E: S-DF-1 — 오늘의 운세를 받고 AI 파트너와 대화를 시작하기
 * Scenario: product-definition/scenario/daily-fortune/SCENARIO.md
 * Pages: P010 (home), P012 (daily fortune reveal)
 */
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { authedJson, registerUserWithPartner } from "../helpers";
import { type TestServer, createTestServer } from "../helpers";

let server: TestServer;

beforeEach(() => {
  server = createTestServer();
});

afterEach(() => {
  server.close();
});

describe("S-DF-1: 오늘의 운세 E2E", () => {
  test("S-DF-1.1: 기본 정보 저장 없이 운세 조회 — 200 (data null) 또는 404", async () => {
    const user = await registerUserWithPartner(server.fetch);

    const res = await server.fetch("/api/v1/fortune/today", {
      headers: { Authorization: `Bearer ${user.accessToken}` },
    });
    // No fortune pre-generated yet — server returns 200 with null data or 404
    expect([200, 404]).toContain(res.status);
  });

  test("S-DF-1.2: 기본 정보 저장 후 운세 pre-generate 트리거", async () => {
    const user = await registerUserWithPartner(server.fetch);

    const basicRes = await server.fetch("/api/v1/users/me/basic-info", {
      method: "POST",
      ...authedJson(user.accessToken, {
        name: "별이",
        birthDate: "1997-05-20",
        birthCalendarType: "solar",
        birthTime: null,
        gender: "female",
      }),
    });
    const basicBody = (await basicRes.json()) as { ok: boolean };
    expect(basicRes.status).toBe(200);
    expect(basicBody.ok).toBe(true);
  });

  test("S-DF-1.3: 토큰 없이 운세 조회 — 401", async () => {
    const res = await server.fetch("/api/v1/fortune/today");
    expect(res.status).toBe(401);
  });

  test("S-DF-1.4: 운세 view POST — 200 (데이터 있을 때) 또는 404", async () => {
    const user = await registerUserWithPartner(server.fetch);

    const viewRes = await server.fetch("/api/v1/fortune/today/view", {
      method: "POST",
      ...authedJson(user.accessToken),
    });
    expect([200, 404]).toContain(viewRes.status);
  });
});
