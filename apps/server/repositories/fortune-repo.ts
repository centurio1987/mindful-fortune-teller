import type { DailyFortune, FortuneCard } from "@wrtn/shared";
// apps/server/repositories/fortune-repo.ts — DailyFortune + FortuneCard SQL queries
import { getDb } from "../db/database";

// ── Row types ──────────────────────────────────────────────

interface FortuneRow {
  id: string;
  userId: string;
  partnerId: string;
  fortuneType: string;
  period: string;
  sajuData: string;
  tarotCardId: string | null;
  headlineText: string;
  fullContent: string;
  actionFrameCareful: string;
  actionFrameFocus: string;
  actionFramePrevent: string;
  viewed: number;
  generatedAt: string;
  viewedAt: string | null;
}

interface CardRow {
  id: string;
  cardName: string;
  cardNameEn: string;
  arcanaType: string;
  arcanaNumber: number;
  illustrationUrl: string;
  keywords: string;
  uprightMeaning: string;
  reversedMeaning: string;
}

function rowToFortune(row: FortuneRow): DailyFortune {
  return {
    id: row.id,
    userId: row.userId,
    partnerId: row.partnerId,
    fortuneType: row.fortuneType as DailyFortune["fortuneType"],
    period: row.period,
    sajuData: JSON.parse(row.sajuData) as DailyFortune["sajuData"],
    tarotCardId: row.tarotCardId,
    headlineText: row.headlineText,
    fullContent: row.fullContent || null,
    actionFrameCareful: row.actionFrameCareful || null,
    actionFrameFocus: row.actionFrameFocus || null,
    actionFramePrevent: row.actionFramePrevent || null,
    viewed: row.viewed === 1,
    generatedAt: row.generatedAt,
    viewedAt: row.viewedAt,
  };
}

function rowToCard(row: CardRow): FortuneCard {
  return {
    id: row.id,
    cardName: row.cardName,
    cardNameEn: row.cardNameEn,
    arcanaType: "major",
    arcanaNumber: row.arcanaNumber,
    illustrationUrl: row.illustrationUrl,
    keywords: row.keywords,
    uprightMeaning: row.uprightMeaning,
    reversedMeaning: row.reversedMeaning,
  };
}

/** Returns today's DailyFortune for the user (KST date). */
export function findToday(userId: string): DailyFortune | null {
  const period = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Seoul" }); // YYYY-MM-DD
  const row = getDb()
    .query<FortuneRow, [string, string]>(
      "SELECT * FROM DailyFortune WHERE userId = ? AND fortuneType = 'daily' AND period = ?"
    )
    .get(userId, period);
  return row ? rowToFortune(row) : null;
}

/** Returns the monthly fortune for the user. */
export function findMonthly(userId: string, period: string): DailyFortune | null {
  const row = getDb()
    .query<FortuneRow, [string, string]>(
      "SELECT * FROM DailyFortune WHERE userId = ? AND fortuneType = 'monthly' AND period = ?"
    )
    .get(userId, period);
  return row ? rowToFortune(row) : null;
}

/** Returns the yearly fortune for the user. */
export function findYearly(userId: string, period: string): DailyFortune | null {
  const row = getDb()
    .query<FortuneRow, [string, string]>(
      "SELECT * FROM DailyFortune WHERE userId = ? AND fortuneType = 'yearly' AND period = ?"
    )
    .get(userId, period);
  return row ? rowToFortune(row) : null;
}

export interface CreateFortuneInput {
  id: string;
  userId: string;
  partnerId: string;
  fortuneType: "daily" | "monthly" | "yearly";
  period: string;
  sajuData: object;
  tarotCardId: string | null;
  headlineText: string;
  fullContent: string;
  actionFrameCareful: string;
  actionFrameFocus: string;
  actionFramePrevent: string;
}

/** Creates a new DailyFortune record. */
export function create(input: CreateFortuneInput): DailyFortune {
  const db = getDb();
  db.run(
    `INSERT OR REPLACE INTO DailyFortune
      (id, userId, partnerId, fortuneType, period, sajuData, tarotCardId,
       headlineText, fullContent, actionFrameCareful, actionFrameFocus, actionFramePrevent)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.id,
      input.userId,
      input.partnerId,
      input.fortuneType,
      input.period,
      JSON.stringify(input.sajuData),
      input.tarotCardId,
      input.headlineText,
      input.fullContent,
      input.actionFrameCareful,
      input.actionFrameFocus,
      input.actionFramePrevent,
    ]
  );
  const row = db
    .query<FortuneRow, [string]>("SELECT * FROM DailyFortune WHERE id = ?")
    .get(input.id);
  if (!row) throw new Error(`Failed to create fortune: ${input.id}`);
  return rowToFortune(row);
}

/** Marks a fortune as viewed, sets viewedAt to now. */
export function markViewed(id: string): DailyFortune {
  const db = getDb();
  db.run("UPDATE DailyFortune SET viewed = 1, viewedAt = datetime('now') WHERE id = ?", [id]);
  const row = db.query<FortuneRow, [string]>("SELECT * FROM DailyFortune WHERE id = ?").get(id);
  if (!row) throw new Error(`Fortune not found: ${id}`);
  return rowToFortune(row);
}

/** Returns a FortuneCard by arcana number. */
export function findCardByArcanaNumber(num: number): FortuneCard | null {
  const row = getDb()
    .query<CardRow, [number]>("SELECT * FROM FortuneCard WHERE arcanaNumber = ?")
    .get(num);
  return row ? rowToCard(row) : null;
}

/** Returns all 22 FortuneCards. */
export function listFortuneCards(): FortuneCard[] {
  return getDb()
    .query<CardRow, []>("SELECT * FROM FortuneCard ORDER BY arcanaNumber")
    .all()
    .map(rowToCard);
}

/** Seeds the 22 Major Arcana fortune cards if the table is empty. */
export function seedFortuneCardsIfEmpty(): void {
  const db = getDb();
  const count = db.query<{ count: number }, []>("SELECT COUNT(*) as count FROM FortuneCard").get();
  if (count && count.count > 0) return;

  const CARDS = [
    {
      num: 0,
      name: "바보",
      nameEn: "The Fool",
      url: "/assets/cards/fool.webp",
      kw: "새로운 시작,모험,순수함",
      up: "새로운 시작과 설레는 출발",
      rev: "무모함과 방향 상실",
    },
    {
      num: 1,
      name: "마법사",
      nameEn: "The Magician",
      url: "/assets/cards/magician.webp",
      kw: "의지,창조,자원",
      up: "내면의 힘을 현실로",
      rev: "속임수와 잠재력 낭비",
    },
    {
      num: 2,
      name: "여사제",
      nameEn: "The High Priestess",
      url: "/assets/cards/high-priestess.webp",
      kw: "직관,신비,내면의 지혜",
      up: "내면의 목소리를 따르는 시간",
      rev: "감추어진 진실과 혼란",
    },
    {
      num: 3,
      name: "여황제",
      nameEn: "The Empress",
      url: "/assets/cards/empress.webp",
      kw: "풍요,창조,자연,모성",
      up: "풍요로움과 창조의 기운",
      rev: "의존과 창조 억압",
    },
    {
      num: 4,
      name: "황제",
      nameEn: "The Emperor",
      url: "/assets/cards/emperor.webp",
      kw: "안정,구조,권위,보호",
      up: "안정적인 기반과 리더십",
      rev: "경직과 지나친 통제",
    },
    {
      num: 5,
      name: "교황",
      nameEn: "The Hierophant",
      url: "/assets/cards/hierophant.webp",
      kw: "전통,배움,신뢰,지혜",
      up: "전통과 지혜로운 안내",
      rev: "규범에 대한 도전",
    },
    {
      num: 6,
      name: "연인",
      nameEn: "The Lovers",
      url: "/assets/cards/lovers.webp",
      kw: "선택,관계,조화,가치",
      up: "중요한 선택과 깊은 연결",
      rev: "불일치와 관계의 흔들림",
    },
    {
      num: 7,
      name: "전차",
      nameEn: "The Chariot",
      url: "/assets/cards/chariot.webp",
      kw: "의지,승리,방향,통제",
      up: "의지로 이루는 전진",
      rev: "방향 상실과 내적 갈등",
    },
    {
      num: 8,
      name: "힘",
      nameEn: "Strength",
      url: "/assets/cards/strength.webp",
      kw: "용기,인내,내면의 힘",
      up: "내면의 힘과 부드러운 용기",
      rev: "자기 의심과 두려움",
    },
    {
      num: 9,
      name: "은둔자",
      nameEn: "The Hermit",
      url: "/assets/cards/hermit.webp",
      kw: "내성,성찰,안내,고독",
      up: "내면으로의 여행과 통찰",
      rev: "고립과 방향 상실",
    },
    {
      num: 10,
      name: "운명의 수레바퀴",
      nameEn: "Wheel of Fortune",
      url: "/assets/cards/wheel.webp",
      kw: "변화,순환,운,전환점",
      up: "흐름의 전환과 새로운 기회",
      rev: "저항과 나쁜 운의 순환",
    },
    {
      num: 11,
      name: "정의",
      nameEn: "Justice",
      url: "/assets/cards/justice.webp",
      kw: "균형,진실,공정,결과",
      up: "진실과 균형의 시간",
      rev: "불공정과 책임 회피",
    },
    {
      num: 12,
      name: "매달린 사람",
      nameEn: "The Hanged Man",
      url: "/assets/cards/hanged-man.webp",
      kw: "기다림,관점,희생,수용",
      up: "다른 관점과 기다림의 지혜",
      rev: "지연과 희생 회피",
    },
    {
      num: 13,
      name: "죽음",
      nameEn: "Death",
      url: "/assets/cards/death.webp",
      kw: "변환,끝과 시작,전환",
      up: "새로운 시작을 위한 전환",
      rev: "변화에 대한 저항",
    },
    {
      num: 14,
      name: "절제",
      nameEn: "Temperance",
      url: "/assets/cards/temperance.webp",
      kw: "균형,조화,인내,통합",
      up: "흐름 속의 균형과 조화",
      rev: "불균형과 과잉",
    },
    {
      num: 15,
      name: "악마",
      nameEn: "The Devil",
      url: "/assets/cards/devil.webp",
      kw: "구속,집착,물질,그림자",
      up: "집착의 패턴 직면하기",
      rev: "해방과 자유",
    },
    {
      num: 16,
      name: "탑",
      nameEn: "The Tower",
      url: "/assets/cards/tower.webp",
      kw: "갑작스런 변화,혼란,해체",
      up: "낡은 것의 붕괴와 새 출발",
      rev: "변화 회피와 내적 갈등",
    },
    {
      num: 17,
      name: "별",
      nameEn: "The Star",
      url: "/assets/cards/star.webp",
      kw: "희망,영감,치유,신뢰",
      up: "희망과 치유의 빛",
      rev: "희망 상실과 불신",
    },
    {
      num: 18,
      name: "달",
      nameEn: "The Moon",
      url: "/assets/cards/moon.webp",
      kw: "무의식,두려움,환상,직관",
      up: "내면의 어둠과 직관",
      rev: "혼란과 두려움 해소",
    },
    {
      num: 19,
      name: "태양",
      nameEn: "The Sun",
      url: "/assets/cards/sun.webp",
      kw: "기쁨,성공,활력,명확함",
      up: "밝은 에너지와 성취",
      rev: "일시적인 흐림",
    },
    {
      num: 20,
      name: "심판",
      nameEn: "Judgement",
      url: "/assets/cards/judgement.webp",
      kw: "성찰,각성,용서,새 출발",
      up: "내면의 각성과 재탄생",
      rev: "자기 의심과 과거 집착",
    },
    {
      num: 21,
      name: "세계",
      nameEn: "The World",
      url: "/assets/cards/world.webp",
      kw: "완성,성취,통합,새 사이클",
      up: "완성과 성취의 순간",
      rev: "미완성과 새 시작 저항",
    },
  ];

  for (const c of CARDS) {
    db.run(
      "INSERT INTO FortuneCard (id, cardName, cardNameEn, arcanaNumber, illustrationUrl, keywords, uprightMeaning, reversedMeaning) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      [`card-${c.num}`, c.name, c.nameEn, c.num, c.url, c.kw, c.up, c.rev]
    );
  }
}
