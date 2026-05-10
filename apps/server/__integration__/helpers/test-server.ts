// apps/server/__integration__/helpers/test-server.ts
// In-process test server that routes requests without network I/O.
// Uses Bun.serve with in-memory routes but calls handlers directly via fetch to avoid
// global DB singleton conflicts between parallel test files.
import { Database } from "bun:sqlite";
import type { BunRequest } from "bun";
import { setDb, withDb } from "../../db/database";
import { seedFortuneCardsIfEmpty } from "../../repositories/fortune-repo";
import { seedPartnersIfEmpty } from "../../repositories/partner-repo";
import { handleLogin, handleLogout, handleRefresh, handleRegister } from "../../routes/auth";
import {
  handleCreateConversation,
  handleGetMessages,
  handlePostMessage,
} from "../../routes/conversations";
import {
  handleGetMonthlyFortune,
  handleGetTodayFortune,
  handleGetYearlyFortune,
  handleViewTodayFortune,
} from "../../routes/fortune";
import {
  handleCreateJournal,
  handleDeleteJournal,
  handleGetJournal,
  handleGetJournalPrompt,
  handleGetJournalTree,
  handleGetJournals,
  handleUpdateJournal,
} from "../../routes/journals";
import { handleDeleteMemory, handleGetMemory } from "../../routes/memory";
import {
  handleAddMirrorTag,
  handleConfirmMirrorTag,
  handleGetMirror,
  handleRemoveMirrorTag,
  handleUpdateMirrorBase,
} from "../../routes/mirror";
import {
  handleGetNotifications,
  handleGetUnreadCount,
  handleMarkNotificationRead,
} from "../../routes/notifications";
import {
  handleGetPartners,
  handleSelectPartner,
  handleUpdateSpeechTone,
} from "../../routes/partners";
import {
  handleGetScroll,
  handleGetScrollChapter,
  handlePageReaction,
  handleTriggerScroll,
} from "../../routes/scroll";
import {
  handleGetMe,
  handleMarkMirrorVisited,
  handlePatchMe,
  handlePostBasicInfo,
} from "../../routes/users";

// Full schema for integration tests
const SCHEMA = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS User (
  id TEXT PRIMARY KEY, name TEXT NOT NULL DEFAULT '', email TEXT NOT NULL UNIQUE,
  passwordHash TEXT NOT NULL, birthDate TEXT NOT NULL DEFAULT '',
  birthCalendarType TEXT NOT NULL DEFAULT 'solar', birthTime TEXT,
  birthTimeUnknown INTEGER NOT NULL DEFAULT 0, gender TEXT NOT NULL DEFAULT 'F',
  selectedPartnerId TEXT, onboardingCompleted INTEGER NOT NULL DEFAULT 0,
  onboardingStep TEXT NOT NULL DEFAULT 'partner_select',
  mirrorOnboardingVisited INTEGER NOT NULL DEFAULT 0,
  speechTonePreference TEXT NOT NULL DEFAULT 'formal',
  speechToneUserInitiated INTEGER NOT NULL DEFAULT 0,
  createdAt TEXT NOT NULL DEFAULT (datetime('now')), updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS UserRefreshToken (
  id TEXT PRIMARY KEY, userId TEXT NOT NULL REFERENCES User(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE, expiresAt TEXT NOT NULL,
  createdAt TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS AIPartner (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, nameEn TEXT NOT NULL,
  description TEXT NOT NULL, illustrationUrl TEXT NOT NULL, personalityTone TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS UserPartnerRelation (
  id TEXT PRIMARY KEY, userId TEXT NOT NULL REFERENCES User(id) ON DELETE CASCADE,
  partnerId TEXT NOT NULL REFERENCES AIPartner(id),
  intimacyScore INTEGER NOT NULL DEFAULT 0, conversationCount INTEGER NOT NULL DEFAULT 0,
  currentSpeechTone TEXT NOT NULL DEFAULT 'formal', speechToneSwitched INTEGER NOT NULL DEFAULT 0,
  firstContactAt TEXT NOT NULL DEFAULT (datetime('now')), lastInteractionAt TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(userId, partnerId)
);

CREATE TABLE IF NOT EXISTS UserMemory (
  id TEXT PRIMARY KEY, userId TEXT NOT NULL REFERENCES User(id) ON DELETE CASCADE,
  memoryType TEXT NOT NULL, category TEXT NOT NULL, content TEXT NOT NULL,
  sourceType TEXT NOT NULL, sourceId TEXT, userConfirmed INTEGER NOT NULL DEFAULT 0,
  recordedAt TEXT NOT NULL DEFAULT (datetime('now')), expiresAt TEXT
);

CREATE TABLE IF NOT EXISTS Journal (
  id TEXT PRIMARY KEY, userId TEXT NOT NULL REFERENCES User(id) ON DELETE CASCADE,
  toolType TEXT NOT NULL DEFAULT 'journal', content TEXT NOT NULL DEFAULT '',
  voiceUrl TEXT, photoUrl TEXT, dynamicPromptUsed TEXT,
  aiReferenceEnabled INTEGER NOT NULL DEFAULT 1,
  createdAt TEXT NOT NULL DEFAULT (datetime('now')), updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS JournalEmotionTag (
  id TEXT PRIMARY KEY, journalId TEXT NOT NULL REFERENCES Journal(id) ON DELETE CASCADE,
  emotion TEXT NOT NULL, colorCode TEXT NOT NULL, emoji TEXT NOT NULL, customWord TEXT,
  taggedAt TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS JournalTreeNode (
  id TEXT PRIMARY KEY, userId TEXT NOT NULL REFERENCES User(id) ON DELETE CASCADE,
  keyword TEXT NOT NULL, frequency INTEGER NOT NULL DEFAULT 1,
  recencyWeight REAL NOT NULL DEFAULT 1.0, lastSeenAt TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt TEXT NOT NULL DEFAULT (datetime('now')), UNIQUE(userId, keyword)
);

CREATE TABLE IF NOT EXISTS JournalTreeEdge (
  id TEXT PRIMARY KEY, fromNodeId TEXT NOT NULL REFERENCES JournalTreeNode(id) ON DELETE CASCADE,
  toNodeId TEXT NOT NULL REFERENCES JournalTreeNode(id) ON DELETE CASCADE,
  coOccurrenceCount INTEGER NOT NULL DEFAULT 1, UNIQUE(fromNodeId, toNodeId)
);

CREATE TABLE IF NOT EXISTS Mirror (
  id TEXT PRIMARY KEY, userId TEXT NOT NULL UNIQUE REFERENCES User(id) ON DELETE CASCADE,
  nickname TEXT, selfIntroduction TEXT, clarityScore REAL NOT NULL DEFAULT 0.0,
  createdAt TEXT NOT NULL DEFAULT (datetime('now')), updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS MirrorTag (
  id TEXT PRIMARY KEY, mirrorId TEXT NOT NULL REFERENCES Mirror(id) ON DELETE CASCADE,
  area TEXT NOT NULL, content TEXT NOT NULL, sourceType TEXT NOT NULL,
  isActive INTEGER NOT NULL DEFAULT 1, userConfirmed INTEGER NOT NULL DEFAULT 0,
  clarityDecayAt TEXT,
  createdAt TEXT NOT NULL DEFAULT (datetime('now')), updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS Conversation (
  id TEXT PRIMARY KEY, userId TEXT NOT NULL REFERENCES User(id) ON DELETE CASCADE,
  partnerId TEXT NOT NULL REFERENCES AIPartner(id),
  conversationType TEXT NOT NULL DEFAULT 'daily_chat', status TEXT NOT NULL DEFAULT 'active',
  startedAt TEXT NOT NULL DEFAULT (datetime('now')), endedAt TEXT
);

CREATE TABLE IF NOT EXISTS Message (
  id TEXT PRIMARY KEY, conversationId TEXT NOT NULL REFERENCES Conversation(id) ON DELETE CASCADE,
  role TEXT NOT NULL, content TEXT NOT NULL,
  isMemoryQuote INTEGER NOT NULL DEFAULT 0, quotedMemoryId TEXT, linkedFortuneId TEXT,
  sentAt TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS DailyFortune (
  id TEXT PRIMARY KEY, userId TEXT NOT NULL REFERENCES User(id) ON DELETE CASCADE,
  partnerId TEXT NOT NULL REFERENCES AIPartner(id),
  fortuneType TEXT NOT NULL DEFAULT 'daily', period TEXT NOT NULL,
  sajuData TEXT NOT NULL DEFAULT '{}', tarotCardId TEXT,
  headlineText TEXT NOT NULL DEFAULT '', fullContent TEXT,
  actionFrameCareful TEXT, actionFrameFocus TEXT, actionFramePrevent TEXT,
  viewed INTEGER NOT NULL DEFAULT 0,
  generatedAt TEXT NOT NULL DEFAULT (datetime('now')), viewedAt TEXT,
  UNIQUE(userId, fortuneType, period)
);

CREATE TABLE IF NOT EXISTS FortuneCard (
  id TEXT PRIMARY KEY, cardName TEXT NOT NULL, cardNameEn TEXT NOT NULL,
  arcanaType TEXT NOT NULL DEFAULT 'major', arcanaNumber INTEGER NOT NULL UNIQUE,
  illustrationUrl TEXT NOT NULL, keywords TEXT NOT NULL,
  uprightMeaning TEXT NOT NULL, reversedMeaning TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ScrollOfDestiny (
  id TEXT PRIMARY KEY, userId TEXT NOT NULL UNIQUE REFERENCES User(id) ON DELETE CASCADE,
  partnerId TEXT NOT NULL REFERENCES AIPartner(id), hasPrologueChapter INTEGER NOT NULL DEFAULT 0,
  createdAt TEXT NOT NULL DEFAULT (datetime('now')), updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ScrollChapter (
  id TEXT PRIMARY KEY, scrollId TEXT NOT NULL REFERENCES ScrollOfDestiny(id) ON DELETE CASCADE,
  parentChapterId TEXT REFERENCES ScrollChapter(id),
  chapterType TEXT NOT NULL, title TEXT NOT NULL, theme TEXT,
  chapterOrder INTEGER NOT NULL DEFAULT 0, createdAt TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ScrollPage (
  id TEXT PRIMARY KEY, chapterId TEXT NOT NULL REFERENCES ScrollChapter(id) ON DELETE CASCADE,
  content TEXT NOT NULL, branchingSection TEXT, userReaction TEXT,
  userFeedback TEXT, userEmotion TEXT, sourceConversationId TEXT,
  notificationSent INTEGER NOT NULL DEFAULT 0,
  createdAt TEXT NOT NULL DEFAULT (datetime('now')), readAt TEXT
);

CREATE TABLE IF NOT EXISTS FortuneNotification (
  id TEXT PRIMARY KEY, userId TEXT NOT NULL REFERENCES User(id) ON DELETE CASCADE,
  notificationType TEXT NOT NULL, referenceId TEXT,
  isRead INTEGER NOT NULL DEFAULT 0, isPersistent INTEGER NOT NULL DEFAULT 0,
  triggeredAt TEXT NOT NULL DEFAULT (datetime('now')), readAt TEXT, expiresAt TEXT
);

CREATE TABLE IF NOT EXISTS NotificationSettings (
  userId                       TEXT PRIMARY KEY REFERENCES User(id) ON DELETE CASCADE,
  scrollNotification           INTEGER NOT NULL DEFAULT 1 CHECK(scrollNotification IN (0, 1)),
  monthlyFortuneNotification   INTEGER NOT NULL DEFAULT 1 CHECK(monthlyFortuneNotification IN (0, 1)),
  yearlyFortuneNotification    INTEGER NOT NULL DEFAULT 1 CHECK(yearlyFortuneNotification IN (0, 1)),
  journalReminderEnabled       INTEGER NOT NULL DEFAULT 0 CHECK(journalReminderEnabled IN (0, 1)),
  journalReminderTimes         TEXT NOT NULL DEFAULT '[]',
  updatedAt                    TEXT NOT NULL DEFAULT (datetime('now'))
);
`;

/** Route table: method + path → handler */
type RouteHandler = (req: BunRequest<string>) => Promise<Response>;

// Routes without path params
const routes: Record<string, Record<string, RouteHandler>> = {
  "/api/v1/auth/register": { POST: handleRegister },
  "/api/v1/auth/login": { POST: handleLogin },
  "/api/v1/auth/refresh": { POST: handleRefresh },
  "/api/v1/auth/logout": { POST: handleLogout },
  "/api/v1/users/me": { GET: handleGetMe as RouteHandler, PATCH: handlePatchMe as RouteHandler },
  "/api/v1/users/me/basic-info": { POST: handlePostBasicInfo as RouteHandler },
  "/api/v1/users/me/onboarding/mirror-visited": {
    POST: handleMarkMirrorVisited as RouteHandler,
  },
  "/api/v1/partners": { GET: handleGetPartners as RouteHandler },
  "/api/v1/partners/select": { PUT: handleSelectPartner as RouteHandler },
  "/api/v1/partners/speech-tone": { PATCH: handleUpdateSpeechTone as RouteHandler },
  "/api/v1/conversations": { POST: handleCreateConversation as RouteHandler },
  "/api/v1/journals/prompt": { GET: handleGetJournalPrompt as RouteHandler },
  "/api/v1/journals/tree": { GET: handleGetJournalTree as RouteHandler },
  "/api/v1/journals": {
    GET: handleGetJournals as RouteHandler,
    POST: handleCreateJournal as RouteHandler,
  },
  "/api/v1/mirror": {
    GET: handleGetMirror as RouteHandler,
    PATCH: handleUpdateMirrorBase as RouteHandler,
  },
  "/api/v1/mirror/tags": { POST: handleAddMirrorTag as RouteHandler },
  "/api/v1/fortune/today": { GET: handleGetTodayFortune as RouteHandler },
  "/api/v1/fortune/today/view": { POST: handleViewTodayFortune as RouteHandler },
  "/api/v1/fortune/monthly": { GET: handleGetMonthlyFortune as RouteHandler },
  "/api/v1/fortune/yearly": { GET: handleGetYearlyFortune as RouteHandler },
  "/api/v1/scroll": { GET: handleGetScroll as RouteHandler },
  "/api/v1/scroll/trigger": { POST: handleTriggerScroll as RouteHandler },
  "/api/v1/memory": { GET: handleGetMemory as RouteHandler },
  "/api/v1/notifications/unread-count": { GET: handleGetUnreadCount as RouteHandler },
  "/api/v1/notifications": { GET: handleGetNotifications as RouteHandler },
};

// Routes with path params — pattern match
const paramRoutes: Array<{
  pattern: RegExp;
  paramNames: string[];
  methods: Record<string, (params: Record<string, string>, req: Request) => Promise<Response>>;
}> = [
  {
    pattern: /^\/api\/v1\/conversations\/([^/]+)\/messages$/,
    paramNames: ["id"],
    methods: {
      GET: (p, req) =>
        handleGetMessages(makeParamReq(req, p) as BunRequest<"/api/v1/conversations/:id/messages">),
      POST: (p, req) =>
        handlePostMessage(makeParamReq(req, p) as BunRequest<"/api/v1/conversations/:id/messages">),
    },
  },
  {
    pattern: /^\/api\/v1\/journals\/([^/]+)$/,
    paramNames: ["id"],
    methods: {
      GET: (p, req) => handleGetJournal(makeParamReq(req, p) as BunRequest<"/api/v1/journals/:id">),
      PATCH: (p, req) =>
        handleUpdateJournal(makeParamReq(req, p) as BunRequest<"/api/v1/journals/:id">),
      DELETE: (p, req) =>
        handleDeleteJournal(makeParamReq(req, p) as BunRequest<"/api/v1/journals/:id">),
    },
  },
  {
    pattern: /^\/api\/v1\/mirror\/tags\/([^/]+)\/confirm$/,
    paramNames: ["id"],
    methods: {
      POST: (p, req) =>
        handleConfirmMirrorTag(
          makeParamReq(req, p) as BunRequest<"/api/v1/mirror/tags/:id/confirm">
        ),
    },
  },
  {
    pattern: /^\/api\/v1\/mirror\/tags\/([^/]+)$/,
    paramNames: ["id"],
    methods: {
      DELETE: (p, req) =>
        handleRemoveMirrorTag(makeParamReq(req, p) as BunRequest<"/api/v1/mirror/tags/:id">),
    },
  },
  {
    pattern: /^\/api\/v1\/scroll\/chapters\/([^/]+)$/,
    paramNames: ["id"],
    methods: {
      GET: (p, req) =>
        handleGetScrollChapter(makeParamReq(req, p) as BunRequest<"/api/v1/scroll/chapters/:id">),
    },
  },
  {
    pattern: /^\/api\/v1\/scroll\/pages\/([^/]+)\/reaction$/,
    paramNames: ["id"],
    methods: {
      POST: (p, req) =>
        handlePageReaction(makeParamReq(req, p) as BunRequest<"/api/v1/scroll/pages/:id/reaction">),
    },
  },
  {
    pattern: /^\/api\/v1\/memory\/([^/]+)$/,
    paramNames: ["id"],
    methods: {
      DELETE: (p, req) =>
        handleDeleteMemory(makeParamReq(req, p) as BunRequest<"/api/v1/memory/:id">),
    },
  },
  {
    pattern: /^\/api\/v1\/notifications\/([^/]+)\/read$/,
    paramNames: ["id"],
    methods: {
      PATCH: (p, req) =>
        handleMarkNotificationRead(
          makeParamReq(req, p) as BunRequest<"/api/v1/notifications/:id/read">
        ),
    },
  },
];

/** Creates a BunRequest-compatible object with route params */
function makeParamReq(req: Request, params: Record<string, string>): BunRequest<string> {
  // BunRequest<T> extends Request with `params` and `cookies`. In the in-process test server
  // we don't have cookies, but handlers only use `params`, so this cast is safe.
  return Object.assign(req, { params }) as unknown as BunRequest<string>;
}

export interface TestServer {
  fetch: (path: string, init?: RequestInit) => Promise<Response>;
  db: Database;
  close: () => void;
}

/** Creates an in-process test server. Routes requests directly to handlers (no network I/O). */
export function createTestServer(): TestServer {
  const db = new Database(":memory:");
  db.run(SCHEMA);
  setDb(db);

  // Seed static data inside the per-server DB scope so they target the right DB
  withDb(db, () => {
    seedPartnersIfEmpty();
    seedFortuneCardsIfEmpty();
  });

  async function dispatchRequest(path: string, init?: RequestInit): Promise<Response> {
    return withDb(db, async () => {
      const url = `http://localhost${path}`;
      const req = new Request(url, init);
      const method = req.method.toUpperCase();

      // Parse pathname only (ignore query string for routing)
      const pathname = new URL(url).pathname;

      // Try exact routes first
      const exactRoute = routes[pathname];
      if (exactRoute) {
        const handler = exactRoute[method];
        if (handler) {
          try {
            return await handler(req as BunRequest<string>);
          } catch (err) {
            if (err instanceof Response) return err;
            console.error("[test-server] handler error", err);
            return Response.json(
              { ok: false, error: { code: "INTERNAL_ERROR", message: String(err) } },
              { status: 500 }
            );
          }
        }
        return Response.json(
          { ok: false, error: { code: "NOT_FOUND", message: "Method not allowed" } },
          { status: 405 }
        );
      }

      // Try param routes
      for (const route of paramRoutes) {
        const match = pathname.match(route.pattern);
        if (match) {
          const params: Record<string, string> = {};
          route.paramNames.forEach((name, i) => {
            params[name] = match[i + 1] ?? "";
          });
          const handler = route.methods[method];
          if (handler) {
            try {
              return await handler(params, req);
            } catch (err) {
              if (err instanceof Response) return err;
              console.error("[test-server] handler error", err);
              return Response.json(
                { ok: false, error: { code: "INTERNAL_ERROR", message: String(err) } },
                { status: 500 }
              );
            }
          }
          return Response.json(
            { ok: false, error: { code: "NOT_FOUND", message: "Method not allowed" } },
            { status: 405 }
          );
        }
      }

      return Response.json(
        {
          ok: false,
          error: { code: "NOT_FOUND", message: `Route not found: ${method} ${pathname}` },
        },
        { status: 404 }
      );
    });
  }

  return {
    fetch: dispatchRequest,
    db,
    close: () => {
      db.close();
    },
  };
}
