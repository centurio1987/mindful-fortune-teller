// apps/web/src/api/client.ts — base fetch client with token injection

export class ApiError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number = 400
  ) {
    super(message);
    this.name = "ApiError";
  }
}

const BASE_URL = "/api/v1";

/**
 * Base fetch wrapper that injects the Authorization header and normalizes responses.
 * All API endpoints return { ok: boolean, data?, error? }.
 * Throws ApiError on non-ok responses.
 */
export async function apiFetch<T>(
  path: string,
  options: RequestInit & { token?: string } = {}
): Promise<T> {
  const { token, ...fetchOptions } = options;

  const headers = new Headers(fetchOptions.headers);
  if (!(fetchOptions.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    ...fetchOptions,
    headers,
  });

  let body: unknown;
  try {
    body = await res.json();
  } catch {
    throw new ApiError("PARSE_ERROR", `Failed to parse response: ${res.statusText}`, res.status);
  }

  const typed = body as { ok: boolean; data?: T; error?: { code: string; message: string } };

  if (!typed.ok) {
    throw new ApiError(
      typed.error?.code ?? "UNKNOWN",
      typed.error?.message ?? "An error occurred",
      res.status
    );
  }

  return typed.data as T;
}
