import { Database } from "bun:sqlite";
// apps/server/services/notification-service.test.ts
import { afterEach, beforeEach, expect, test } from "bun:test";
import { randomUUID } from "node:crypto";
import { setDb } from "../db/database";
import * as notificationService from "./notification-service";

const SQL_SCHEMA = `
  CREATE TABLE IF NOT EXISTS User (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
    passwordHash TEXT NOT NULL, birthDate TEXT NOT NULL, gender TEXT NOT NULL DEFAULT 'F',
    onboardingStep TEXT NOT NULL DEFAULT 'partner_select',
    onboardingCompleted INTEGER NOT NULL DEFAULT 0,
    speechTonePreference TEXT NOT NULL DEFAULT 'formal',
    speechToneUserInitiated INTEGER NOT NULL DEFAULT 0,
    createdAt TEXT NOT NULL DEFAULT (datetime('now')), updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS FortuneNotification (
    id TEXT PRIMARY KEY, userId TEXT NOT NULL REFERENCES User(id) ON DELETE CASCADE,
    notificationType TEXT NOT NULL, referenceId TEXT,
    isRead INTEGER NOT NULL DEFAULT 0, isPersistent INTEGER NOT NULL DEFAULT 0,
    triggeredAt TEXT NOT NULL DEFAULT (datetime('now')), readAt TEXT, expiresAt TEXT
  );
`;

let db: Database;
let userId: string;

beforeEach(() => {
  db = new Database(":memory:");
  db.run("PRAGMA foreign_keys = ON;");
  db.run(SQL_SCHEMA);
  setDb(db);

  userId = randomUUID();
  db.run("INSERT INTO User (id, name, email, passwordHash, birthDate) VALUES (?, ?, ?, ?, ?)", [
    userId,
    "Test",
    "test@test.com",
    "hash",
    "1990-01-01",
  ]);
});

afterEach(() => {
  db.close();
});

test("createNotification — creates a notification record", () => {
  const notification = notificationService.createNotification(
    userId,
    "scroll_new_page",
    "page-id-123",
    true
  );

  expect(notification.id).toBeTruthy();
  expect(notification.userId).toBe(userId);
  expect(notification.notificationType).toBe("scroll_new_page");
  expect(notification.referenceId).toBe("page-id-123");
  expect(notification.isPersistent).toBe(true);
  expect(notification.isRead).toBe(false);
});

test("listNotifications — returns notifications for user", () => {
  notificationService.createNotification(userId, "scroll_new_page", null);
  notificationService.createNotification(userId, "monthly_fortune", null);

  const result = notificationService.listNotifications(userId);
  expect(result.notifications).toHaveLength(2);
  expect(result.nextCursor).toBeNull();
});

test("listNotifications — pagination returns nextCursor when full page", () => {
  for (let i = 0; i < 3; i++) {
    notificationService.createNotification(userId, "journal_reminder", null);
  }

  const result = notificationService.listNotifications(userId, 2);
  expect(result.notifications).toHaveLength(2);
  expect(result.nextCursor).toBeTruthy();
});

test("markRead — marks notification as read", () => {
  const notification = notificationService.createNotification(userId, "scroll_new_chapter", null);
  expect(notification.isRead).toBe(false);

  notificationService.markRead(notification.id, userId);

  const result = notificationService.listNotifications(userId);
  const updated = result.notifications.find((n) => n.id === notification.id);
  expect(updated?.isRead).toBe(true);
  expect(updated?.readAt).toBeTruthy();
});

test("markRead — throws NOTIFICATION_NOT_FOUND for unknown id", () => {
  expect(() => notificationService.markRead("nonexistent", userId)).toThrow(
    expect.objectContaining({ code: "NOTIFICATION_NOT_FOUND" })
  );
});

test("markRead — throws AUTH_INVALID for wrong user", () => {
  const notification = notificationService.createNotification(userId, "yearly_fortune", null);

  expect(() => notificationService.markRead(notification.id, "other-user")).toThrow(
    expect.objectContaining({ code: "AUTH_INVALID" })
  );
});

test("getUnreadCount — returns correct unread count", () => {
  notificationService.createNotification(userId, "scroll_new_page", null);
  notificationService.createNotification(userId, "monthly_fortune", null);

  const count1 = notificationService.getUnreadCount(userId);
  expect(count1).toBe(2);

  const { notifications } = notificationService.listNotifications(userId);
  const firstId = notifications[0]?.id;
  if (firstId) notificationService.markRead(firstId, userId);

  const count2 = notificationService.getUnreadCount(userId);
  expect(count2).toBe(1);
});
