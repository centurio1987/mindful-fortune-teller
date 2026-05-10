-- 0002-notification-settings.sql
-- Adds per-user notification preferences (PATCH /notifications/settings).
-- One row per user; created lazily on first read or write.

CREATE TABLE IF NOT EXISTS NotificationSettings (
  userId                       TEXT PRIMARY KEY REFERENCES User(id) ON DELETE CASCADE,
  scrollNotification           INTEGER NOT NULL DEFAULT 1 CHECK(scrollNotification IN (0, 1)),
  monthlyFortuneNotification   INTEGER NOT NULL DEFAULT 1 CHECK(monthlyFortuneNotification IN (0, 1)),
  yearlyFortuneNotification    INTEGER NOT NULL DEFAULT 1 CHECK(yearlyFortuneNotification IN (0, 1)),
  journalReminderEnabled       INTEGER NOT NULL DEFAULT 0 CHECK(journalReminderEnabled IN (0, 1)),
  -- JSON array of HH:MM strings, e.g. '["21:00","22:30"]'
  journalReminderTimes         TEXT NOT NULL DEFAULT '[]',
  updatedAt                    TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Append the seed table to the integration test schema bundle (test-server.ts SCHEMA constant)
-- if/when it copies from this file. Tests for now use the production migration via migrate.ts.
