import { NotificationListQuerySchema } from "@wrtn/shared";
import type { ErrorCode } from "@wrtn/shared";
// apps/server/routes/notifications.ts — GET /notifications, PATCH /notifications/:id/read
import type { BunRequest } from "bun";
import { verifyAuth } from "../middleware/auth";
import { apiError, apiSuccess } from "../middleware/error";
import * as notificationService from "../services/notification-service";

/** GET /api/v1/notifications — list notifications with cursor pagination */
export async function handleGetNotifications(req: BunRequest): Promise<Response> {
  const { userId } = await verifyAuth(req);
  const url = new URL(req.url);
  const queryParsed = NotificationListQuerySchema.safeParse(Object.fromEntries(url.searchParams));

  const limit = queryParsed.success ? queryParsed.data.limit : 20;
  const cursor = queryParsed.success ? queryParsed.data.cursor : undefined;

  const result = notificationService.listNotifications(userId, limit, cursor);
  return apiSuccess(result);
}

/** PATCH /api/v1/notifications/:id/read — mark a notification as read */
export async function handleMarkNotificationRead(
  req: BunRequest<"/api/v1/notifications/:id/read">
): Promise<Response> {
  const { userId } = await verifyAuth(req);
  const notificationId = req.params.id;

  try {
    notificationService.markRead(notificationId, userId);
    return apiSuccess(null);
  } catch (err) {
    const e = err as { code?: ErrorCode; status?: number; message?: string };
    return apiError(e.code ?? "INTERNAL_ERROR", e.message ?? "Failed", e.status ?? 500);
  }
}

/** GET /api/v1/notifications/unread-count — get unread count */
export async function handleGetUnreadCount(req: BunRequest): Promise<Response> {
  const { userId } = await verifyAuth(req);
  const count = notificationService.getUnreadCount(userId);
  return apiSuccess({ count });
}

/** GET /api/v1/notifications/settings — fetch the user's notification preferences */
export async function handleGetNotificationSettings(req: BunRequest): Promise<Response> {
  const { userId } = await verifyAuth(req);
  const settings = notificationService.getNotificationSettings(userId);
  return apiSuccess({ settings });
}

const HHMM_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

/** PATCH /api/v1/notifications/settings — update the user's notification preferences */
export async function handleUpdateNotificationSettings(req: BunRequest): Promise<Response> {
  const { userId } = await verifyAuth(req);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError("INVALID_INPUT", "Invalid JSON body");
  }

  if (typeof body !== "object" || body === null) {
    return apiError("INVALID_INPUT", "Body must be an object");
  }
  const b = body as Record<string, unknown>;

  const requireBool = (key: string): boolean | string => {
    const v = b[key];
    if (typeof v !== "boolean") return `${key} must be boolean`;
    return v;
  };

  const scrollNotification = requireBool("scrollNotification");
  if (typeof scrollNotification === "string") return apiError("INVALID_INPUT", scrollNotification);
  const monthlyFortuneNotification = requireBool("monthlyFortuneNotification");
  if (typeof monthlyFortuneNotification === "string")
    return apiError("INVALID_INPUT", monthlyFortuneNotification);
  const yearlyFortuneNotification = requireBool("yearlyFortuneNotification");
  if (typeof yearlyFortuneNotification === "string")
    return apiError("INVALID_INPUT", yearlyFortuneNotification);
  const journalReminderEnabled = requireBool("journalReminderEnabled");
  if (typeof journalReminderEnabled === "string")
    return apiError("INVALID_INPUT", journalReminderEnabled);

  const timesRaw = b.journalReminderTimes;
  if (!Array.isArray(timesRaw)) {
    return apiError("INVALID_INPUT", "journalReminderTimes must be an array");
  }
  if (!timesRaw.every((t): t is string => typeof t === "string" && HHMM_RE.test(t))) {
    return apiError("INVALID_INPUT", "journalReminderTimes must be HH:MM strings");
  }

  const settings = notificationService.updateNotificationSettings(userId, {
    scrollNotification,
    monthlyFortuneNotification,
    yearlyFortuneNotification,
    journalReminderEnabled,
    journalReminderTimes: timesRaw,
  });
  return apiSuccess({ updated: true, settings });
}
