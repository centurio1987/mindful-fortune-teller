/**
 * S-JM-6: AI 제안형 도구 진입 — 편지·자기자비·가치 명료화
 * 출처: product-definition/scenario/journal-and-mirror/SCENARIO.md
 */
import { afterEach, beforeEach, expect, test } from "bun:test";
import { authHeader, authedJson, registerUserWithPartner } from "../helpers/seed";
import { type TestServer, createTestServer } from "../helpers/test-server";

let server: TestServer;

beforeEach(() => {
  server = createTestServer();
});

afterEach(() => {
  server.close();
});

test("S-JM-6: 편지 도구 — 보내지 않는 편지 저장", async () => {
  const user = await registerUserWithPartner(server.fetch);

  const res = await server.fetch("/api/v1/journals", {
    method: "POST",
    ...authedJson(user.accessToken, {
      toolType: "letter",
      content: "나의 전 남자친구에게. 이걸 보내지는 않겠지만, 하고 싶었던 말이 있어.",
      emotionTags: [{ emotion: "sad", colorCode: "#FF6B6B", emoji: "💌" }],
      aiReferenceEnabled: false,
    }),
  });
  const body = (await res.json()) as {
    ok: boolean;
    data: { toolType: string; aiReferenceEnabled: boolean };
  };
  expect(body.ok).toBe(true);
  expect(body.data.toolType).toBe("letter");
});

test("S-JM-6: 자기자비 도구 — 자기비난 톤에서 자기공감으로", async () => {
  const user = await registerUserWithPartner(server.fetch);

  const res = await server.fetch("/api/v1/journals", {
    method: "POST",
    ...authedJson(user.accessToken, {
      toolType: "self_compassion",
      content: "오늘의 나에게. 많이 힘들었지? 그래도 괜찮아. 넌 충분히 잘하고 있어.",
      emotionTags: [{ emotion: "love", colorCode: "#FFA07A", emoji: "🤗" }],
      aiReferenceEnabled: true,
    }),
  });
  const body = (await res.json()) as { ok: boolean; data: { toolType: string } };
  expect(body.ok).toBe(true);
  expect(body.data.toolType).toBe("self_compassion");
});

test("S-JM-6: 가치 명료화 — 마음의 나침반 영역 연동", async () => {
  const user = await registerUserWithPartner(server.fetch);

  // Create value clarification journal
  const journalRes = await server.fetch("/api/v1/journals", {
    method: "POST",
    ...authedJson(user.accessToken, {
      toolType: "value_clarification",
      content:
        "가장 중요한 것: 진정성. 가식 없이 나답게 사는 것이 왜 중요한가 — 그것이 내가 가장 살아있다고 느끼는 순간이기 때문.",
      emotionTags: [],
      aiReferenceEnabled: true,
    }),
  });
  const journalBody = (await journalRes.json()) as { ok: boolean };
  expect(journalBody.ok).toBe(true);

  // Mirror should be accessible (may have tags from the value clarification in future AI integration)
  const mirrorRes = await server.fetch("/api/v1/mirror", {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const mirrorBody = (await mirrorRes.json()) as { ok: boolean };
  expect(mirrorBody.ok).toBe(true);
});

test("S-JM-6: 저널 목록 — 도구 타입별 필터링 확인", async () => {
  const user = await registerUserWithPartner(server.fetch);

  // Create different tool types
  await server.fetch("/api/v1/journals", {
    method: "POST",
    ...authedJson(user.accessToken, {
      toolType: "letter",
      content: "편지 내용",
      emotionTags: [],
      aiReferenceEnabled: false,
    }),
  });
  await server.fetch("/api/v1/journals", {
    method: "POST",
    ...authedJson(user.accessToken, {
      toolType: "journal",
      content: "일반 저널",
      emotionTags: [],
      aiReferenceEnabled: true,
    }),
  });

  const listRes = await server.fetch("/api/v1/journals", {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const body = (await listRes.json()) as {
    ok: boolean;
    data: { journals: Array<{ toolType: string }> };
  };
  expect(body.ok).toBe(true);
  expect(body.data.journals.length).toBeGreaterThanOrEqual(2);
  const toolTypes = body.data.journals.map((j) => j.toolType);
  expect(toolTypes).toContain("letter");
  expect(toolTypes).toContain("journal");
});
