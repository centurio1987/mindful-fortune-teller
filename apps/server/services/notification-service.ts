// apps/server/services/notification-service.ts — FortuneNotification business logic
import type { FortuneNotification, NotificationType } from "@wrtn/shared";
import * as notificationRepo from "../repositories/notification-repo";

/** Lists notifications for a user with cursor pagination. */
export function listNotifications(
  userId: string,
  limit = 20,
  cursor?: string
): { notifications: FortuneNotification[]; nextCursor: string | null } {
  const notifications = notificationRepo.listByUser(userId, limit, cursor);
  const nextCursor =
    notifications.length === limit
      ? (notifications[notifications.length - 1]?.triggeredAt ?? null)
      : null;
  return { notifications, nextCursor };
}

/** Creates a notification for a user. */
export function createNotification(
  userId: string,
  type: NotificationType,
  referenceId?: string | null,
  isPersistent = false,
  expiresAt?: string | null
): FortuneNotification {
  return notificationRepo.create({
    userId,
    notificationType: type,
    referenceId: referenceId ?? null,
    isPersistent,
    expiresAt: expiresAt ?? null,
  });
}

/** Marks a notification as read (with ownership check). */
export function markRead(notificationId: string, userId: string): void {
  const notification = notificationRepo.findById(notificationId);
  if (!notification) {
    throw Object.assign(new Error("Notification not found"), {
      code: "NOTIFICATION_NOT_FOUND",
      status: 404,
    });
  }
  if (notification.userId !== userId) {
    throw Object.assign(new Error("Not authorized"), { code: "AUTH_INVALID", status: 403 });
  }
  notificationRepo.markRead(notificationId);
}

/** Returns unread count for a user. */
export function getUnreadCount(userId: string): number {
  return notificationRepo.unreadCount(userId);
}

/** Returns the user's notification preferences (with defaults if never set). */
export function getNotificationSettings(userId: string): notificationRepo.NotificationSettings {
  return notificationRepo.getSettings(userId);
}

/** Upserts the user's notification preferences. */
export function updateNotificationSettings(
  userId: string,
  input: notificationRepo.NotificationSettings
): notificationRepo.NotificationSettings {
  return notificationRepo.upsertSettings(userId, input);
}
