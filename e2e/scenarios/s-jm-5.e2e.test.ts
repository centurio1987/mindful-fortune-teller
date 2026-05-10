/**
 * E2E: S-JM-5 — 저널 삭제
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

describe("S-JM-5: 저널 삭제 E2E", () => {
  test("S-JM-5.1: 저널 삭제 후 조회 — 404", async () => {
    const user = await registerUser(server.fetch);

    const createRes = await server.fetch("/api/v1/journals", {
      method: "POST",
      ...authedJson(user.accessToken, { content: "삭제할 기록", toolType: "journal" }),
    });
    const createBody = (await createRes.json()) as { data: { id: string } };
    const journalId = createBody.data.id;

    const deleteRes = await server.fetch(`/api/v1/journals/${journalId}`, {
      method: "DELETE",
      headers: authHeader(user.accessToken),
    });
    expect(deleteRes.status).toBe(200);

    const getRes = await server.fetch(`/api/v1/journals/${journalId}`, {
      headers: authHeader(user.accessToken),
    });
    expect(getRes.status).toBe(404);
  });

  test("S-JM-5.2: 다른 사용자의 저널 삭제 — 403", async () => {
    const user1 = await registerUser(server.fetch);
    const user2 = await registerUser(server.fetch);

    const createRes = await server.fetch("/api/v1/journals", {
      method: "POST",
      ...authedJson(user1.accessToken, { content: "보호된 기록", toolType: "journal" }),
    });
    const createBody = (await createRes.json()) as { data: { id: string } };
    const journalId = createBody.data.id;

    const deleteRes = await server.fetch(`/api/v1/journals/${journalId}`, {
      method: "DELETE",
      headers: authHeader(user2.accessToken),
    });
    expect(deleteRes.status).toBe(403);
  });

  test("S-JM-5.3: 존재하지 않는 저널 삭제 — 404", async () => {
    const user = await registerUser(server.fetch);

    const res = await server.fetch("/api/v1/journals/nonexistent-id", {
      method: "DELETE",
      headers: authHeader(user.accessToken),
    });
    expect(res.status).toBe(404);
  });
});
