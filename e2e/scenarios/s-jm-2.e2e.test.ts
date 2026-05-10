/**
 * E2E: S-JM-2 — 저널 감정 태그 (emotion tagging)
 * Scenario: product-definition/scenario/journal-and-mirror/SCENARIO.md
 * Pages: P020 (journal detail)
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

describe("S-JM-2: 저널 감정 태그 E2E", () => {
  test("S-JM-2.1: 저널 생성 후 내용 수정 (PATCH content)", async () => {
    const user = await registerUser(server.fetch);

    const createRes = await server.fetch("/api/v1/journals", {
      method: "POST",
      ...authedJson(user.accessToken, { content: "오늘은 행복했다", toolType: "journal" }),
    });
    const createBody = (await createRes.json()) as { data: { id: string } };
    const journalId = createBody.data.id;

    const patchRes = await server.fetch(`/api/v1/journals/${journalId}`, {
      method: "PATCH",
      ...authedJson(user.accessToken, { content: "오늘은 정말 행복했다" }),
    });
    const patchBody = (await patchRes.json()) as { ok: boolean };
    expect(patchRes.status).toBe(200);
    expect(patchBody.ok).toBe(true);
  });

  test("S-JM-2.2: 저널 단건 조회", async () => {
    const user = await registerUser(server.fetch);

    const createRes = await server.fetch("/api/v1/journals", {
      method: "POST",
      ...authedJson(user.accessToken, { content: "저널 내용", toolType: "journal" }),
    });
    const createBody = (await createRes.json()) as { data: { id: string } };
    const journalId = createBody.data.id;

    const getRes = await server.fetch(`/api/v1/journals/${journalId}`, {
      headers: authHeader(user.accessToken),
    });
    // Journal data is at data.id directly
    const getBody = (await getRes.json()) as { ok: boolean; data: { id: string; content: string } };
    expect(getRes.status).toBe(200);
    expect(getBody.data.id).toBe(journalId);
    expect(getBody.data.content).toBe("저널 내용");
  });

  test("S-JM-2.3: 다른 사용자의 저널 접근 — 403", async () => {
    const user1 = await registerUser(server.fetch);
    const user2 = await registerUser(server.fetch);

    const createRes = await server.fetch("/api/v1/journals", {
      method: "POST",
      ...authedJson(user1.accessToken, { content: "비밀 저널", toolType: "journal" }),
    });
    const createBody = (await createRes.json()) as { data: { id: string } };
    const journalId = createBody.data.id;

    const getRes = await server.fetch(`/api/v1/journals/${journalId}`, {
      headers: authHeader(user2.accessToken),
    });
    expect(getRes.status).toBe(403);
  });
});
