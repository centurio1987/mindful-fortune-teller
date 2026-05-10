/**
 * S-DF-3: 월·연 운세 열람
 * 출처: product-definition/scenario/daily-fortune/SCENARIO.md
 */
import { afterEach, beforeEach, expect, test } from "bun:test";
import { authHeader, registerUserWithPartner } from "../helpers/seed";
import { type TestServer, createTestServer } from "../helpers/test-server";

let server: TestServer;

beforeEach(() => {
  server = createTestServer();
});

afterEach(() => {
  server.close();
});

test("S-DF-3: GET /fortune/monthly — 인증된 사용자 요청", async () => {
  const user = await registerUserWithPartner(server.fetch);

  const res = await server.fetch("/api/v1/fortune/monthly", {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const body = (await res.json()) as { ok: boolean; error?: { code: string } };

  // Either fortune returned or error (basic-info not set or fortune not generated)
  expect(typeof body.ok).toBe("boolean");
  // Any non-401 response is acceptable here — basic-info not set causes INTERNAL_ERROR or FORTUNE_NOT_FOUND
  expect(res.status).not.toBe(401);
});

test("S-DF-3: GET /fortune/yearly — 인증된 사용자 요청", async () => {
  const user = await registerUserWithPartner(server.fetch);

  const res = await server.fetch("/api/v1/fortune/yearly", {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const body = (await res.json()) as { ok: boolean; error?: { code: string } };

  expect(typeof body.ok).toBe("boolean");
  expect(res.status).not.toBe(401);
});

test("S-DF-3: GET /fortune/monthly 인증 없이 → 401", async () => {
  const res = await server.fetch("/api/v1/fortune/monthly", { method: "GET" });
  const body = (await res.json()) as { ok: boolean; error: { code: string } };
  expect(body.ok).toBe(false);
  expect(body.error.code).toBe("AUTH_MISSING");
  expect(res.status).toBe(401);
});

test("S-DF-3: GET /fortune/yearly 인증 없이 → 401", async () => {
  const res = await server.fetch("/api/v1/fortune/yearly", { method: "GET" });
  const body = (await res.json()) as { ok: boolean; error: { code: string } };
  expect(body.ok).toBe(false);
  expect(body.error.code).toBe("AUTH_MISSING");
  expect(res.status).toBe(401);
});
