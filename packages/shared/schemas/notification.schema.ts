import { z } from "zod";

export const NotificationResponseSchema = z.object({
  id: z.string(),
  notificationType: z.enum([
    "scroll_new_page",
    "scroll_new_chapter",
    "monthly_fortune",
    "yearly_fortune",
    "journal_reminder",
  ]),
  referenceId: z.string(),
  isRead: z.boolean(),
  isPersistent: z.boolean(),
  triggeredAt: z.string(),
  readAt: z.string().nullable(),
  expiresAt: z.string().nullable(),
});

export const NotificationListQuerySchema = z.object({
  unreadOnly: z.coerce.boolean().default(false),
  cursor: z.string().optional(),
  limit: z.coerce.number().min(1).max(50).default(20),
});

export const MarkNotificationReadRequestSchema = z.object({
  read: z.boolean().default(true),
});

export type NotificationResponse = z.infer<typeof NotificationResponseSchema>;
export type NotificationListQuery = z.infer<typeof NotificationListQuerySchema>;
export type MarkNotificationReadRequest = z.infer<typeof MarkNotificationReadRequestSchema>;
