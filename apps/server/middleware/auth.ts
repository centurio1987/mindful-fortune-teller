// apps/server/middleware/auth.ts — JWT verification middleware

import type { ErrorCode } from "@wrtn/shared";

export interface AuthContext {
  userId: string;
}

interface JwtPayload {
  sub: string;
  exp: number;
  iat: number;
}

const JWT_SECRET = process.env.JWT_SECRET ?? "dev-secret-change-in-production";

/**
 * Signs a JWT Access Token with the user's ID as subject.
 * Uses HMAC-SHA256 (HS256). Token lifetime: 15 minutes.
 */
export async function signAccessToken(userId: string): Promise<string> {
  const header = base64UrlEncode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const now = Math.floor(Date.now() / 1000);
  const payload = base64UrlEncode(JSON.stringify({ sub: userId, iat: now, exp: now + 15 * 60 }));
  const signature = await hmacSha256(`${header}.${payload}`, JWT_SECRET);
  return `${header}.${payload}.${signature}`;
}

/**
 * Extracts and verifies the JWT from the Authorization header.
 * Returns AuthContext with userId if valid, throws a Response on failure.
 */
export async function verifyAuth(req: Request): Promise<AuthContext> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    throw authError("AUTH_MISSING", "Missing authorization header", 401);
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw authError("AUTH_INVALID", "Empty token", 401);
  }

  const parts = token.split(".");
  if (parts.length !== 3) {
    throw authError("AUTH_INVALID", "Malformed token", 401);
  }

  const [header, payloadB64, sig] = parts as [string, string, string];

  // Verify signature
  const expectedSig = await hmacSha256(`${header}.${payloadB64}`, JWT_SECRET);
  if (!timingSafeEqual(sig, expectedSig)) {
    throw authError("AUTH_INVALID", "Invalid token signature", 401);
  }

  // Decode payload
  let payload: JwtPayload;
  try {
    payload = JSON.parse(base64UrlDecode(payloadB64)) as JwtPayload;
  } catch {
    throw authError("AUTH_INVALID", "Invalid token payload", 401);
  }

  // Check expiry
  const now = Math.floor(Date.now() / 1000);
  if (payload.exp < now) {
    throw authError("AUTH_EXPIRED", "Token has expired", 401);
  }

  if (!payload.sub) {
    throw authError("AUTH_INVALID", "Token missing subject", 401);
  }

  return { userId: payload.sub };
}

// ── helpers ──────────────────────────────────────────────

function authError(code: ErrorCode, message: string, status: number): Response {
  return Response.json({ ok: false, error: { code, message } }, { status });
}

function base64UrlEncode(input: string): string {
  return btoa(input).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
}

function base64UrlDecode(input: string): string {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/");
  const padding = padded.length % 4;
  const withPad = padding ? padded + "=".repeat(4 - padding) : padded;
  return atob(withPad);
}

async function hmacSha256(data: string, secret: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sigBuffer = await crypto.subtle.sign("HMAC", key, encoder.encode(data));
  const bytes = new Uint8Array(sigBuffer);
  const binary = Array.from(bytes)
    .map((b) => String.fromCharCode(b))
    .join("");
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
}

/** Constant-time string comparison to prevent timing attacks. */
function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}
