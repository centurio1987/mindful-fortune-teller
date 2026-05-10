import type { User } from "@wrtn/shared";
// apps/server/repositories/user-repo.ts — User SQL queries
import { getDb } from "../db/database";

// ── Row type ──────────────────────────────────────────────

interface UserRow {
  id: string;
  name: string | null;
  email: string;
  passwordHash: string;
  birthDate: string | null;
  birthCalendarType: string;
  birthTime: string | null;
  birthTimeUnknown: number;
  gender: string | null;
  selectedPartnerId: string | null;
  onboardingCompleted: number;
  onboardingStep: string;
  mirrorOnboardingVisited: number;
  speechTonePreference: string;
  speechToneUserInitiated: number;
  createdAt: string;
  updatedAt: string;
}

/** Maps DB gender shortcode to domain gender value */
function mapGender(g: string | null): User["gender"] {
  if (!g) return null;
  if (g === "F" || g === "female") return "female";
  if (g === "M" || g === "male") return "male";
  if (g === "other") return "other";
  return null;
}

/** Maps domain gender value to DB shortcode ('F'/'M') */
function toDbGender(g: string | null | undefined): string {
  if (!g) return "F"; // default
  if (g === "female" || g === "F") return "F";
  if (g === "male" || g === "M") return "M";
  return "F"; // other → F as fallback (DB only supports F/M)
}

function rowToUser(row: UserRow): User {
  return {
    id: row.id,
    name: row.name || null,
    email: row.email,
    birthDate: row.birthDate || null,
    birthCalendarType: row.birthCalendarType as User["birthCalendarType"],
    birthTime: row.birthTime,
    birthTimeUnknown: row.birthTimeUnknown === 1,
    gender: mapGender(row.gender),
    selectedPartnerId: row.selectedPartnerId,
    onboardingCompleted: row.onboardingCompleted === 1,
    onboardingStep: row.onboardingStep as User["onboardingStep"],
    mirrorOnboardingVisited: row.mirrorOnboardingVisited === 1,
    speechTonePreference: row.speechTonePreference as User["speechTonePreference"],
    speechToneUserInitiated: row.speechToneUserInitiated === 1,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

/** Finds a user by ID. Returns null if not found. */
export function findById(id: string): User | null {
  const row = getDb().query<UserRow, [string]>("SELECT * FROM User WHERE id = ?").get(id);
  return row ? rowToUser(row) : null;
}

/** Finds a user by email. Returns null if not found. */
export function findByEmail(email: string): User | null {
  const row = getDb().query<UserRow, [string]>("SELECT * FROM User WHERE email = ?").get(email);
  return row ? rowToUser(row) : null;
}

/** Returns the raw passwordHash for a user (for bcrypt comparison). */
export function getPasswordHash(userId: string): string | null {
  const row = getDb()
    .query<{ passwordHash: string }, [string]>("SELECT passwordHash FROM User WHERE id = ?")
    .get(userId);
  return row?.passwordHash ?? null;
}

/** Returns the raw passwordHash looked up by email. */
export function getPasswordHashByEmail(email: string): { id: string; passwordHash: string } | null {
  const row = getDb()
    .query<{ id: string; passwordHash: string }, [string]>(
      "SELECT id, passwordHash FROM User WHERE email = ?"
    )
    .get(email);
  return row ?? null;
}

export interface CreateUserInput {
  id: string;
  email: string;
  passwordHash: string;
  name?: string | null;
  gender?: string | null;
}

/** Creates a new user row with default onboarding state. */
export function create(input: CreateUserInput): User {
  const db = getDb();
  db.run(
    `INSERT INTO User (id, email, passwordHash, name, birthDate, gender, birthCalendarType, birthTimeUnknown, onboardingCompleted, onboardingStep, speechTonePreference, speechToneUserInitiated)
     VALUES (?, ?, ?, ?, '', ?, 'solar', 0, 0, 'partner_select', 'formal', 0)`,
    [input.id, input.email, input.passwordHash, input.name ?? "", toDbGender(input.gender)]
  );
  const row = db.query<UserRow, [string]>("SELECT * FROM User WHERE id = ?").get(input.id);
  if (!row) throw new Error(`Failed to create user: ${input.id}`);
  return rowToUser(row);
}

export interface UpdateUserInput {
  name?: string | null;
  birthDate?: string | null;
  birthCalendarType?: "solar" | "lunar";
  birthTime?: string | null;
  birthTimeUnknown?: boolean;
  gender?: "male" | "female" | "other" | null;
  selectedPartnerId?: string | null;
  onboardingCompleted?: boolean;
  onboardingStep?: User["onboardingStep"];
  mirrorOnboardingVisited?: boolean;
  speechTonePreference?: "formal" | "casual";
  speechToneUserInitiated?: boolean;
}

/** Updates user fields. Only provided fields are changed. */
export function update(id: string, input: UpdateUserInput): User {
  const db = getDb();
  const sets: string[] = [];
  const values: unknown[] = [];

  if (input.name !== undefined) {
    sets.push("name = ?");
    values.push(input.name ?? "");
  }
  if (input.birthDate !== undefined) {
    sets.push("birthDate = ?");
    values.push(input.birthDate ?? "");
  }
  if (input.birthCalendarType !== undefined) {
    sets.push("birthCalendarType = ?");
    values.push(input.birthCalendarType);
  }
  if (input.birthTime !== undefined) {
    sets.push("birthTime = ?");
    values.push(input.birthTime);
  }
  if (input.birthTimeUnknown !== undefined) {
    sets.push("birthTimeUnknown = ?");
    values.push(input.birthTimeUnknown ? 1 : 0);
  }
  if (input.gender !== undefined) {
    sets.push("gender = ?");
    values.push(toDbGender(input.gender));
  }
  if (input.selectedPartnerId !== undefined) {
    sets.push("selectedPartnerId = ?");
    values.push(input.selectedPartnerId);
  }
  if (input.onboardingCompleted !== undefined) {
    sets.push("onboardingCompleted = ?");
    values.push(input.onboardingCompleted ? 1 : 0);
  }
  if (input.onboardingStep !== undefined) {
    sets.push("onboardingStep = ?");
    values.push(input.onboardingStep);
  }
  if (input.mirrorOnboardingVisited !== undefined) {
    sets.push("mirrorOnboardingVisited = ?");
    values.push(input.mirrorOnboardingVisited ? 1 : 0);
  }
  if (input.speechTonePreference !== undefined) {
    sets.push("speechTonePreference = ?");
    values.push(input.speechTonePreference);
  }
  if (input.speechToneUserInitiated !== undefined) {
    sets.push("speechToneUserInitiated = ?");
    values.push(input.speechToneUserInitiated ? 1 : 0);
  }

  if (sets.length === 0) {
    const row = db.query<UserRow, [string]>("SELECT * FROM User WHERE id = ?").get(id);
    if (!row) throw new Error(`User not found: ${id}`);
    return rowToUser(row);
  }

  sets.push("updatedAt = datetime('now')");
  values.push(id);

  db.run(`UPDATE User SET ${sets.join(", ")} WHERE id = ?`, values as Parameters<typeof db.run>[1]);

  const row = db.query<UserRow, [string]>("SELECT * FROM User WHERE id = ?").get(id);
  if (!row) throw new Error(`User not found after update: ${id}`);
  return rowToUser(row);
}
