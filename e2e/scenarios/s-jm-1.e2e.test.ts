/**
 * E2E: S-JM-1 — 저널 작성 (journal entry creation)
 * Scenario: product-definition/scenario/journal-and-mirror/SCENARIO.md
 * Pages: P018 (journal list), P019 (editor)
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

describe("S-JM-1: 저널 작성 E2E", () => {
  test("S-JM-1.1: 저널 생성", async () => {
    const user = await registerUser(server.fetch);

    const res = await server.fetch("/api/v1/journals", {
      method: "POST",
      ...authedJson(user.accessToken, {
        content: "오늘은 맑고 따뜻한 날씨였다",
        toolType: "journal",
      }),
    });
    // Journal id is directly at data.id (not data.journal.id)
    const body = (await res.json()) as { ok: boolean; data: { id: string } };
    expect(res.status).toBe(201);
    expect(body.ok).toBe(true);
    expect(body.data.id).toBeDefined();
  });

  test("S-JM-1.2: 저널 목록 조회", async () => {
    const user = await registerUser(server.fetch);

    await server.fetch("/api/v1/journals", {
      method: "POST",
      ...authedJson(user.accessToken, {
        content: "첫 번째 기록",
        toolType: "journal",
      }),
    });

    const listRes = await server.fetch("/api/v1/journals", {
      headers: authHeader(user.accessToken),
    });
    const listBody = (await listRes.json()) as { ok: boolean; data: { journals: unknown[] } };
    expect(listRes.status).toBe(200);
    expect(listBody.ok).toBe(true);
    expect(listBody.data.journals.length).toBeGreaterThan(0);
  });

  test("S-JM-1.3: 빈 내용 저널 생성 — 서버 허용 (201)", async () => {
    // ADR: server does not reject empty content (auto-save pattern allows empty)
    const user = await registerUser(server.fetch);

    const res = await server.fetch("/api/v1/journals", {
      method: "POST",
      ...authedJson(user.accessToken, { content: "", toolType: "journal" }),
    });
    // Server accepts empty content (editor auto-saves)
    expect([201]).toContain(res.status);
  });

  test("S-JM-1.4: 인증 없이 저널 조회 — 401", async () => {
    const res = await server.fetch("/api/v1/journals");
    expect(res.status).toBe(401);
  });
});
