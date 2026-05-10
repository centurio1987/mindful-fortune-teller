/**
 * E2E: S-JM-9 — 저널 편지/도구 (tool-based journal entry)
 * Scenario: product-definition/scenario/journal-and-mirror/SCENARIO.md
 * Pages: P022 (tool editor)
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

describe("S-JM-9: 저널 도구 E2E", () => {
  test("S-JM-9.1: letter 타입 저널 생성", async () => {
    const user = await registerUser(server.fetch);

    const res = await server.fetch("/api/v1/journals", {
      method: "POST",
      ...authedJson(user.accessToken, {
        content: "미래의 나에게 보내는 편지",
        toolType: "letter",
      }),
    });
    // Journal data is at data.id directly (not data.journal.id)
    const body = (await res.json()) as {
      ok: boolean;
      data: { id: string; toolType: string };
    };
    expect(res.status).toBe(201);
    expect(body.ok).toBe(true);
    expect(body.data.id).toBeDefined();
  });

  test("S-JM-9.2: self_compassion 타입 저널 생성", async () => {
    const user = await registerUser(server.fetch);

    const res = await server.fetch("/api/v1/journals", {
      method: "POST",
      ...authedJson(user.accessToken, {
        content: "나 자신에게 보내는 자기자비 편지",
        toolType: "self_compassion",
      }),
    });
    const body = (await res.json()) as { ok: boolean };
    expect(res.status).toBe(201);
    expect(body.ok).toBe(true);
  });

  test("S-JM-9.3: value_clarification 타입 저널 생성", async () => {
    const user = await registerUser(server.fetch);

    const res = await server.fetch("/api/v1/journals", {
      method: "POST",
      ...authedJson(user.accessToken, {
        content: "내가 중요하게 생각하는 가치",
        toolType: "value_clarification",
      }),
    });
    const body = (await res.json()) as { ok: boolean };
    expect(res.status).toBe(201);
    expect(body.ok).toBe(true);
  });

  test("S-JM-9.4: 도구 유형별 목록 필터 — 전체 조회 포함", async () => {
    const user = await registerUser(server.fetch);

    await server.fetch("/api/v1/journals", {
      method: "POST",
      ...authedJson(user.accessToken, { content: "편지1", toolType: "letter" }),
    });
    await server.fetch("/api/v1/journals", {
      method: "POST",
      ...authedJson(user.accessToken, { content: "저널1", toolType: "journal" }),
    });

    const listRes = await server.fetch("/api/v1/journals", {
      headers: authHeader(user.accessToken),
    });
    const listBody = (await listRes.json()) as { data: { journals: unknown[] } };
    expect(listRes.status).toBe(200);
    expect(listBody.data.journals.length).toBeGreaterThanOrEqual(2);
  });
});
