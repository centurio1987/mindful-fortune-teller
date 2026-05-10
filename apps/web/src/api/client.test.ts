import { beforeEach, expect, mock, test } from "bun:test";
import { ApiError, apiFetch } from "./client";

// Mock global fetch
const mockFetch = mock(async (_url: string, _init?: RequestInit): Promise<Response> => {
  return new Response(JSON.stringify({ ok: true, data: {} }), { status: 200 });
});

beforeEach(() => {
  // Cast through unknown to satisfy the full typeof fetch signature (which includes preconnect etc.)
  globalThis.fetch = mockFetch as unknown as typeof fetch;
  mockFetch.mockClear();
});

test("apiFetch — ok:true response returns data", async () => {
  const responseData = { id: "u-1", name: "테스터" };
  mockFetch.mockResolvedValueOnce(
    new Response(JSON.stringify({ ok: true, data: responseData }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    })
  );

  const result = await apiFetch<typeof responseData>("/users/me", { token: "test-token" });

  expect(result).toEqual(responseData);
});

test("apiFetch — ok:false response throws ApiError with code and message", async () => {
  mockFetch.mockResolvedValueOnce(
    new Response(
      JSON.stringify({
        ok: false,
        error: { code: "FORTUNE_NOT_FOUND", message: "No fortune for today" },
      }),
      { status: 404, headers: { "Content-Type": "application/json" } }
    )
  );

  let thrown: ApiError | undefined;
  try {
    await apiFetch("/fortune/today");
  } catch (e) {
    thrown = e as ApiError;
  }

  expect(thrown).toBeInstanceOf(ApiError);
  expect(thrown?.code).toBe("FORTUNE_NOT_FOUND");
  expect(thrown?.message).toBe("No fortune for today");
  expect(thrown?.status).toBe(404);
});

test("apiFetch — injects Authorization header when token provided", async () => {
  mockFetch.mockResolvedValueOnce(
    new Response(JSON.stringify({ ok: true, data: null }), { status: 200 })
  );

  await apiFetch("/some/endpoint", { token: "my-access-token" });

  const [, init] = mockFetch.mock.calls[0] as [string, RequestInit];
  const headers = new Headers(init?.headers);
  expect(headers.get("Authorization")).toBe("Bearer my-access-token");
});

test("apiFetch — does not set Authorization header when token is absent", async () => {
  mockFetch.mockResolvedValueOnce(
    new Response(JSON.stringify({ ok: true, data: null }), { status: 200 })
  );

  await apiFetch("/some/endpoint");

  const [, init] = mockFetch.mock.calls[0] as [string, RequestInit];
  const headers = new Headers(init?.headers);
  expect(headers.get("Authorization")).toBeNull();
});

test("apiFetch — sets Content-Type application/json by default", async () => {
  mockFetch.mockResolvedValueOnce(
    new Response(JSON.stringify({ ok: true, data: null }), { status: 200 })
  );

  await apiFetch("/some/endpoint", { method: "POST", body: JSON.stringify({ foo: "bar" }) });

  const [, init] = mockFetch.mock.calls[0] as [string, RequestInit];
  const headers = new Headers(init?.headers);
  expect(headers.get("Content-Type")).toBe("application/json");
});

test("apiFetch — uses /api/v1 base URL prefix", async () => {
  mockFetch.mockResolvedValueOnce(
    new Response(JSON.stringify({ ok: true, data: null }), { status: 200 })
  );

  await apiFetch("/auth/login");

  const [url] = mockFetch.mock.calls[0] as [string, RequestInit];
  expect(url).toBe("/api/v1/auth/login");
});

test("apiFetch — throws ApiError with UNKNOWN code when error body is missing", async () => {
  mockFetch.mockResolvedValueOnce(new Response(JSON.stringify({ ok: false }), { status: 500 }));

  let thrown: ApiError | undefined;
  try {
    await apiFetch("/broken");
  } catch (e) {
    thrown = e as ApiError;
  }

  expect(thrown).toBeInstanceOf(ApiError);
  expect(thrown?.code).toBe("UNKNOWN");
});
