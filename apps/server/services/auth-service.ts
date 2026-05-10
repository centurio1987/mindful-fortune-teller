// apps/server/services/auth-service.ts — authentication business logic
import type { LoginRequest, RegisterRequest } from "@wrtn/shared";
import { signAccessToken } from "../middleware/auth";
import * as refreshTokenRepo from "../repositories/refresh-token-repo";
import * as userRepo from "../repositories/user-repo";

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  onboardingCompleted: boolean;
  onboardingStep: "partner_select" | "intimacy" | "basic_info" | "mirror" | "completed";
  /** Mirrors User.mirrorOnboardingVisited — drives S-FC §이탈·재개 거울 분기. */
  mirrorOnboardingVisited: boolean;
}

const REFRESH_TOKEN_DAYS = 30;

/** Generates a cryptographically secure opaque refresh token */
function generateOpaqueToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function generateId(): string {
  return crypto.randomUUID();
}

function refreshTokenExpiresAt(): string {
  const d = new Date();
  d.setDate(d.getDate() + REFRESH_TOKEN_DAYS);
  return d.toISOString();
}

async function generateTokens(
  userId: string
): Promise<{ accessToken: string; refreshToken: string }> {
  const accessToken = await signAccessToken(userId);
  const refreshToken = generateOpaqueToken();

  refreshTokenRepo.create({
    id: generateId(),
    userId,
    token: refreshToken,
    expiresAt: refreshTokenExpiresAt(),
  });

  return { accessToken, refreshToken };
}

/**
 * Registers a new user. Hashes password with Bun's built-in argon2id.
 * Returns JWT access token + refresh token.
 */
export async function register(input: RegisterRequest): Promise<AuthTokens & { userId: string }> {
  const existing = userRepo.findByEmail(input.email);
  if (existing) {
    throw Object.assign(new Error("Email already exists"), {
      code: "EMAIL_ALREADY_EXISTS",
      status: 409,
    });
  }

  const passwordHash = await Bun.password.hash(input.password, { algorithm: "argon2id" });
  const userId = generateId();

  const user = userRepo.create({ id: userId, email: input.email, passwordHash });
  const { accessToken, refreshToken } = await generateTokens(userId);

  return {
    userId: user.id,
    accessToken,
    refreshToken,
    onboardingCompleted: user.onboardingCompleted,
    onboardingStep: user.onboardingStep,
    mirrorOnboardingVisited: user.mirrorOnboardingVisited,
  };
}

/**
 * Validates email + password, returns JWT access token + refresh token.
 */
export async function login(input: LoginRequest): Promise<AuthTokens> {
  const record = userRepo.getPasswordHashByEmail(input.email);
  if (!record) {
    throw Object.assign(new Error("Invalid credentials"), {
      code: "INVALID_CREDENTIALS",
      status: 401,
    });
  }

  const valid = await Bun.password.verify(input.password, record.passwordHash);
  if (!valid) {
    throw Object.assign(new Error("Invalid credentials"), {
      code: "INVALID_CREDENTIALS",
      status: 401,
    });
  }

  const user = userRepo.findById(record.id);
  if (!user) {
    throw Object.assign(new Error("User not found"), { code: "INVALID_CREDENTIALS", status: 401 });
  }

  const { accessToken, refreshToken } = await generateTokens(record.id);

  return {
    accessToken,
    refreshToken,
    onboardingCompleted: user.onboardingCompleted,
    onboardingStep: user.onboardingStep,
    mirrorOnboardingVisited: user.mirrorOnboardingVisited,
  };
}

/**
 * Validates refresh token row, issues new access token.
 * Deletes and replaces the refresh token (rotation).
 */
export async function refresh(
  token: string
): Promise<{ accessToken: string; refreshToken: string }> {
  const record = refreshTokenRepo.findByToken(token);
  if (!record) {
    throw Object.assign(new Error("Invalid refresh token"), {
      code: "INVALID_REFRESH_TOKEN",
      status: 401,
    });
  }

  if (new Date(record.expiresAt) < new Date()) {
    refreshTokenRepo.deleteByToken(token);
    throw Object.assign(new Error("Refresh token expired"), {
      code: "INVALID_REFRESH_TOKEN",
      status: 401,
    });
  }

  // Rotate: delete old, issue new
  refreshTokenRepo.deleteByToken(token);
  const newAccessToken = await signAccessToken(record.userId);
  const newRefreshToken = generateOpaqueToken();

  refreshTokenRepo.create({
    id: generateId(),
    userId: record.userId,
    token: newRefreshToken,
    expiresAt: refreshTokenExpiresAt(),
  });

  return { accessToken: newAccessToken, refreshToken: newRefreshToken };
}

/**
 * Deletes the refresh token row (logout).
 */
export function logout(token: string): void {
  refreshTokenRepo.deleteByToken(token);
}
