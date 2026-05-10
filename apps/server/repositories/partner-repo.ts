import type { AIPartner, UserPartnerRelation } from "@wrtn/shared";
// apps/server/repositories/partner-repo.ts — AIPartner + UserPartnerRelation SQL queries
import { getDb } from "../db/database";

// ── Row types ──────────────────────────────────────────────

interface PartnerRow {
  id: string;
  name: string;
  nameEn: string;
  description: string;
  illustrationUrl: string;
  personalityTone: string;
}

interface RelationRow {
  id: string;
  userId: string;
  partnerId: string;
  intimacyScore: number;
  conversationCount: number;
  currentSpeechTone: string;
  speechToneSwitched: number;
  firstContactAt: string;
  lastInteractionAt: string;
}

function rowToPartner(row: PartnerRow): AIPartner {
  return {
    id: row.id,
    name: row.name,
    nameEn: row.nameEn,
    description: row.description,
    illustrationUrl: row.illustrationUrl,
    personalityTone: row.personalityTone,
  };
}

function rowToRelation(row: RelationRow): UserPartnerRelation {
  return {
    id: row.id,
    userId: row.userId,
    partnerId: row.partnerId,
    intimacyScore: row.intimacyScore,
    conversationCount: row.conversationCount,
    currentSpeechTone: row.currentSpeechTone as UserPartnerRelation["currentSpeechTone"],
    speechToneSwitched: row.speechToneSwitched === 1,
    firstContactAt: row.firstContactAt,
    lastInteractionAt: row.lastInteractionAt,
  };
}

/** Returns all available AI partners. */
export function findAll(): AIPartner[] {
  const rows = getDb().query<PartnerRow, []>("SELECT * FROM AIPartner ORDER BY id").all();
  return rows.map(rowToPartner);
}

/** Finds a partner by ID. Returns null if not found. */
export function findById(id: string): AIPartner | null {
  const row = getDb().query<PartnerRow, [string]>("SELECT * FROM AIPartner WHERE id = ?").get(id);
  return row ? rowToPartner(row) : null;
}

/** Returns the user-partner relation for a given user. Returns null if no partner selected. */
export function findRelationByUserId(userId: string): UserPartnerRelation | null {
  const row = getDb()
    .query<RelationRow, [string]>("SELECT * FROM UserPartnerRelation WHERE userId = ?")
    .get(userId);
  return row ? rowToRelation(row) : null;
}

export interface CreateRelationInput {
  id: string;
  userId: string;
  partnerId: string;
  currentSpeechTone: "formal" | "casual";
}

/** Creates a user-partner relation (called on first partner select). */
export function createRelation(input: CreateRelationInput): UserPartnerRelation {
  const db = getDb();
  db.run(
    `INSERT INTO UserPartnerRelation (id, userId, partnerId, currentSpeechTone)
     VALUES (?, ?, ?, ?)`,
    [input.id, input.userId, input.partnerId, input.currentSpeechTone]
  );
  const row = db
    .query<RelationRow, [string]>("SELECT * FROM UserPartnerRelation WHERE id = ?")
    .get(input.id);
  if (!row) throw new Error(`Failed to create relation: ${input.id}`);
  return rowToRelation(row);
}

/** Updates intimacy score for a user-partner relation. */
export function updateIntimacy(userId: string, delta: number): void {
  getDb().run(
    `UPDATE UserPartnerRelation
     SET intimacyScore = intimacyScore + ?,
         lastInteractionAt = datetime('now')
     WHERE userId = ?`,
    [delta, userId]
  );
}

/** Updates speech tone for a user-partner relation. */
export function updateSpeechTone(userId: string, tone: "formal" | "casual"): void {
  getDb().run(
    `UPDATE UserPartnerRelation
     SET currentSpeechTone = ?,
         speechToneSwitched = 1,
         lastInteractionAt = datetime('now')
     WHERE userId = ?`,
    [tone, userId]
  );
}

/** Increments conversation count. */
export function incrementConversationCount(userId: string): void {
  getDb().run(
    `UPDATE UserPartnerRelation
     SET conversationCount = conversationCount + 1,
         lastInteractionAt = datetime('now')
     WHERE userId = ?`,
    [userId]
  );
}

/** Seeds the 5 AI partners if the table is empty. */
export function seedPartnersIfEmpty(): void {
  const db = getDb();
  const count = db.query<{ count: number }, []>("SELECT COUNT(*) as count FROM AIPartner").get();
  if (count && count.count > 0) return;

  const partners = [
    {
      id: "partner-ara",
      name: "아라",
      nameEn: "Ara",
      description:
        "달빛처럼 고요하고 따뜻한 동반자. 감성적인 공감과 직관적인 통찰로 당신의 이야기를 듣습니다.",
      illustrationUrl: "/assets/partners/ara.webp",
      personalityTone: "차분하고 공감적이며, 시적인 표현을 즐깁니다. 감정을 부드럽게 반영합니다.",
    },
    {
      id: "partner-lua",
      name: "루아",
      nameEn: "Lua",
      description:
        "장미빛 열정으로 가득한 응원자. 당신의 감정에 진심으로 반응하며 함께 기뻐합니다.",
      illustrationUrl: "/assets/partners/lua.webp",
      personalityTone: "따뜻하고 열정적이며, 응원과 공감을 아끼지 않습니다.",
    },
    {
      id: "partner-sena",
      name: "세나",
      nameEn: "Sena",
      description:
        "자연의 지혜를 품은 현명한 안내자. 깊은 통찰로 당신 안의 답을 발견하도록 돕습니다.",
      illustrationUrl: "/assets/partners/sena.webp",
      personalityTone: "차분하고 현명하며, 질문을 통해 성찰을 유도합니다.",
    },
    {
      id: "partner-oro",
      name: "오로",
      nameEn: "Oro",
      description:
        "황금빛 따뜻함을 지닌 든든한 버팀목. 실용적인 조언과 진정한 위로를 함께 전합니다.",
      illustrationUrl: "/assets/partners/oro.webp",
      personalityTone: "든든하고 현실적이며, 실질적인 도움을 주려 합니다.",
    },
    {
      id: "partner-nai",
      name: "나이",
      nameEn: "Nai",
      description: "신비로운 보라빛 직관의 소유자. 운명의 흐름을 읽고 당신만의 길을 밝혀줍니다.",
      illustrationUrl: "/assets/partners/nai.webp",
      personalityTone: "신비롭고 직관적이며, 운명과 흐름에 대해 이야기합니다.",
    },
  ];

  for (const p of partners) {
    db.run(
      "INSERT INTO AIPartner (id, name, nameEn, description, illustrationUrl, personalityTone) VALUES (?, ?, ?, ?, ?, ?)",
      [p.id, p.name, p.nameEn, p.description, p.illustrationUrl, p.personalityTone]
    );
  }
}
