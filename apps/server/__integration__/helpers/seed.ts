// apps/server/__integration__/helpers/seed.ts — Integration test fixture factory

/** Auth header helper for a Bearer token */
export function authHeader(token: string): Record<string, string> {
  return { Authorization: `Bearer ${token}` };
}

/** JSON content-type header */
export const jsonHeaders = { "Content-Type": "application/json" };

/** JSON POST/PATCH helper */
export function jsonBody(data: unknown): { body: string; headers: Record<string, string> } {
  return { body: JSON.stringify(data), headers: jsonHeaders };
}

/** Combined auth + JSON headers */
export function authedJson(
  token: string,
  data?: unknown
): { body?: string; headers: Record<string, string> } {
  return {
    ...(data !== undefined ? { body: JSON.stringify(data) } : {}),
    headers: { ...authHeader(token), ...jsonHeaders },
  };
}

export interface RegisteredUser {
  userId: string;
  email: string;
  accessToken: string;
  refreshToken: string;
}

/** Registers a user and returns credentials. */
export async function registerUser(
  fetch: (path: string, init?: RequestInit) => Promise<Response>,
  overrides?: Partial<{ email: string; password: string; name: string }>
): Promise<RegisteredUser> {
  const email = overrides?.email ?? `test-${crypto.randomUUID().slice(0, 8)}@test.com`;
  const password = overrides?.password ?? "Password123!";
  const name = overrides?.name ?? "Test User";

  const res = await fetch("/api/v1/auth/register", {
    method: "POST",
    ...jsonBody({ email, password, name }),
  });

  const body = (await res.json()) as {
    ok: boolean;
    data: { userId: string; accessToken: string; refreshToken: string };
  };
  if (!body.ok) throw new Error(`Registration failed: ${JSON.stringify(body)}`);

  return {
    userId: body.data.userId,
    email,
    accessToken: body.data.accessToken,
    refreshToken: body.data.refreshToken,
  };
}

/** Registers a user and selects the first available partner. */
export async function registerUserWithPartner(
  fetch: (path: string, init?: RequestInit) => Promise<Response>,
  overrides?: Partial<{ email: string; password: string; name: string }>
): Promise<RegisteredUser & { partnerId: string }> {
  const user = await registerUser(fetch, overrides);

  // Get partners list
  const partnersRes = await fetch("/api/v1/partners", {
    method: "GET",
    headers: authHeader(user.accessToken),
  });
  const partnersBody = (await partnersRes.json()) as {
    ok: boolean;
    data: { partners: Array<{ id: string }> };
  };
  const firstPartner = partnersBody.data.partners[0];
  if (!firstPartner) throw new Error("No partners available");

  // Select partner
  await fetch("/api/v1/partners/select", {
    method: "PUT",
    ...authedJson(user.accessToken, { partnerId: firstPartner.id, speechTonePreference: "formal" }),
  });

  return { ...user, partnerId: firstPartner.id };
}
