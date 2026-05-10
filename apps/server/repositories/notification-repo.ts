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
