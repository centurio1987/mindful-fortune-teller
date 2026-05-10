/**
 * E2E: S-SM-4 — 유대 강화 (bonding) 소울메이트 대화 + 친밀도
 * Scenario: product-definition/scenario/soul-mate/SCENARIO.md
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

describe("S-SM-4: 유대 강화 대화 E2E", () => {
  test("S-SM-4.1: bonding 세션 생성", async () => {
    const user = await registerUserWithPartner(server.fetch);

    const res = await server.fetch("/api/v1/conversations", {
      method: "POST",
      ...authedJson(user.accessToken, {
        partnerId: user.partnerId,
        conversationType: "bonding",
      }),
    });
    const body = (await res.json()) as {
      ok: boolean;
      data: { id: string; conversationType: string };
    };
    // Conversation creation returns 201
    expect(res.status).toBe(201);
    expect(body.data.conversationType).toBe("bonding");
  });

  test("S-SM-4.2: 파트너 목록 조회 (친밀도 포함)", async () => {
    const user = await registerUserWithPartner(server.fetch);

    const res = await server.fetch("/api/v1/partners", {
      headers: authHeader(user.accessToken),
    });
    const body = (await res.json()) as {
      ok: boolean;
      data: { partners: Array<{ id: string }> };
    };
    expect(res.status).toBe(200);
    expect(body.ok).toBe(true);
    expect(body.data.partners.length).toBeGreaterThan(0);
  });

  test("S-SM-4.3: 말투 변경 (formal → casual)", async () => {
    const user = await registerUserWithPartner(server.fetch);

    // SpeechToneRequestSchema requires both speechTone and userInitiated
    const res = await server.fetch("/api/v1/partners/speech-tone", {
      method: "PATCH",
      ...authedJson(user.accessToken, { speechTone: "casual", userInitiated: true }),
    });
    const body = (await res.json()) as { ok: boolean };
    expect(res.status).toBe(200);
    expect(body.ok).toBe(true);
  });
});
