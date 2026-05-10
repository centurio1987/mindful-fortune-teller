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
