import type { FortuneNotification, NotificationType } from "@wrtn/shared";
// apps/server/repositories/notification-repo.ts — FortuneNotification SQL queries
import { getDb } from "../db/database";

interface NotificationRow {
  id: string;
  userId: string;
  notificationType: string;
  referenceId: string | null;
  isRead: number;
  isPersistent: number;
  triggeredAt: string;
  readAt: string | null;
  expiresAt: string | null;
}

function rowToNotification(row: NotificationRow): FortuneNotification {
  return {
    id: row.id,
    userId: row.userId,
    notificationType: row.notificationType as NotificationType,
    referenceId: row.referenceId,
    isRead: row.isRead === 1,
    isPersistent: row.isPersistent === 1,
    triggeredAt: row.triggeredAt,
    readAt: row.readAt,
    expiresAt: row.expiresAt,
  };
}

/** Lists all non-expired notifications for a user, unread first. Supports cursor pagination. */
export function listByUser(userId: string, limit = 20, cursor?: string): FortuneNotification[] {
  const db = getDb();
  const rows = cursor
    ? db
        .query<NotificationRow, [string, string, number]>(
          `SELECT * FROM FortuneNotification
           WHERE userId = ? AND triggeredAt < ?
           AND (expiresAt IS NULL OR expiresAt > datetime('now'))
           ORDER BY isRead ASC, triggeredAt DESC LIMIT ?`
        )
        .all(userId, cursor, limit)
    : db
        .query<NotificationRow, [string, number]>(
          `SELECT * FROM FortuneNotification
           WHERE userId = ?
           AND (expiresAt IS NULL OR expiresAt > datetime('now'))
           ORDER BY isRead ASC, triggeredAt DESC LIMIT ?`
        )
        .all(userId, limit);

  return rows.map(rowToNotification);
}

/** Finds a notification by ID. */
export function findById(id: string): FortuneNotification | null {
  const row = getDb()
    .query<NotificationRow, [string]>("SELECT * FROM FortuneNotification WHERE id = ?")
    .get(id);
  return row ? rowToNotification(row) : null;
}

export interface CreateNotificationInput {
  userId: string;
  notificationType: NotificationType;
  referenceId?: string | null;
  isPersistent?: boolean;
  expiresAt?: string | null;
}

/** Creates a new notification record. */
export function create(input: CreateNotificationInput): FortuneNotification {
  const db = getDb();
  const id = crypto.randomUUID();
  db.run(
    `INSERT INTO FortuneNotification (id, userId, notificationType, referenceId, isPersistent, expiresAt)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      id,
      input.userId,
      input.notificationType,
      input.referenceId ?? null,
      input.isPersistent ? 1 : 0,
      input.expiresAt ?? null,
    ]
  );
  const row = db
    .query<NotificationRow, [string]>("SELECT * FROM FortuneNotification WHERE id = ?")
    .get(id);
  if (!row) throw new Error(`Failed to create notification: ${id}`);
  return rowToNotification(row);
}

/** Marks a notification as read. */
export function markRead(id: string): void {
  getDb().run("UPDATE FortuneNotification SET isRead = 1, readAt = datetime('now') WHERE id = ?", [
    id,
  ]);
}

/** Returns count of unread notifications for a user. */
export function unreadCount(userId: string): number {
  const row = getDb()
    .query<{ count: number }, [string]>(
      "SELECT COUNT(*) as count FROM FortuneNotification WHERE userId = ? AND isRead = 0 AND (expiresAt IS NULL OR expiresAt > datetime('now'))"
    )
    .get(userId);
  return row?.count ?? 0;
}

// ── NotificationSettings ────────────────────────────────────────────────────

export interface NotificationSettings {
  scrollNotification: boolean;
  monthlyFortuneNotification: boolean;
  yearlyFortuneNotification: boolean;
  journalReminderEnabled: boolean;
  journalReminderTimes: string[];
}

interface SettingsRow {
  scrollNotification: number;
  monthlyFortuneNotification: number;
  yearlyFortuneNotification: number;
  journalReminderEnabled: number;
  journalReminderTimes: string;
}

const DEFAULT_SETTINGS: NotificationSettings = {
  scrollNotification: true,
  monthlyFortuneNotification: true,
  yearlyFortuneNotification: true,
  journalReminderEnabled: false,
  journalReminderTimes: [],
};

function rowToSettings(row: SettingsRow): NotificationSettings {
  let times: string[] = [];
  try {
    const parsed = JSON.parse(row.journalReminderTimes);
    if (Array.isArray(parsed)) times = parsed.filter((t): t is string => typeof t === "string");
  } catch {
    times = [];
  }
  return {
    scrollNotification: row.scrollNotification === 1,
    monthlyFortuneNotification: row.monthlyFortuneNotification === 1,
    yearlyFortuneNotification: row.yearlyFortuneNotification === 1,
    journalReminderEnabled: row.journalReminderEnabled === 1,
    journalReminderTimes: times,
  };
}

/** Returns the user's notification settings, falling back to defaults if no row exists. */
export function getSettings(userId: string): NotificationSettings {
  const row = getDb()
    .query<SettingsRow, [string]>(
      `SELECT scrollNotification, monthlyFortuneNotification, yearlyFortuneNotification,
              journalReminderEnabled, journalReminderTimes
       FROM NotificationSettings WHERE userId = ?`
    )
    .get(userId);
  return row ? rowToSettings(row) : DEFAULT_SETTINGS;
}

/** Upserts the user's notification settings and returns the persisted row. */
export function upsertSettings(userId: string, input: NotificationSettings): NotificationSettings {
  getDb().run(
    `INSERT INTO NotificationSettings
       (userId, scrollNotification, monthlyFortuneNotification, yearlyFortuneNotification,
        journalReminderEnabled, journalReminderTimes, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
     ON CONFLICT(userId) DO UPDATE SET
       scrollNotification = excluded.scrollNotification,
       monthlyFortuneNotification = excluded.monthlyFortuneNotification,
       yearlyFortuneNotification = excluded.yearlyFortuneNotification,
       journalReminderEnabled = excluded.journalReminderEnabled,
       journalReminderTimes = excluded.journalReminderTimes,
       updatedAt = datetime('now')`,
    [
      userId,
      input.scrollNotification ? 1 : 0,
      input.monthlyFortuneNotification ? 1 : 0,
      input.yearlyFortuneNotification ? 1 : 0,
      input.journalReminderEnabled ? 1 : 0,
      JSON.stringify(input.journalReminderTimes),
    ]
  );
  return input;
}
