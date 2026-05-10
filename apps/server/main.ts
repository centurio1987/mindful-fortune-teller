import { migrateDb } from "./db/migrate";
import { wrapMethods } from "./middleware/error";
// apps/server/main.ts — Bun.serve entry point
import { handleLogin, handleLogout, handleRefresh, handleRegister } from "./routes/auth";
import {
  handleCreateConversation,
  handleGetMessages,
  handlePostMessage,
} from "./routes/conversations";
import {
  handleGetMonthlyFortune,
  handleGetTodayFortune,
  handleGetYearlyFortune,
  handleViewTodayFortune,
} from "./routes/fortune";
import {
  handleCreateJournal,
  handleDeleteJournal,
  handleGetJournal,
  handleGetJournalPrompt,
  handleGetJournalTree,
  handleGetJournals,
  handleGetJournalsByTreeNode,
  handleUpdateJournal,
} from "./routes/journals";
import { handleDeleteAllMemory, handleDeleteMemory, handleGetMemory } from "./routes/memory";
import {
  handleAddMirrorTag,
  handleConfirmMirrorTag,
  handleGetMirror,
  handleRemoveMirrorTag,
  handleUpdateMirrorBase,
  handleUpdateMirrorTags,
} from "./routes/mirror";
import {
  handleGetNotificationSettings,
  handleGetNotifications,
  handleGetUnreadCount,
  handleMarkNotificationRead,
  handleUpdateNotificationSettings,
} from "./routes/notifications";
import {
  handleGetCurrentPartner,
  handleGetPartners,
  handleSelectPartner,
  handleUpdateSpeechTone,
} from "./routes/partners";
import {
  handleGetScroll,
  handleGetScrollChapter,
  handleGetScrollChapters,
  handleGetScrollPage,
  handleGetScrollPages,
  handleInitScroll,
  handlePageReaction,
  handleTriggerScroll,
} from "./routes/scroll";
import {
  handleCompleteOnboarding,
  handleGetMe,
  handleMarkMirrorVisited,
  handlePatchMe,
  handlePostBasicInfo,
} from "./routes/users";
import { ssrHandler } from "./ssr-app";

const PORT = Number(process.env.PORT ?? 3000);

// Run migrations on startup
await migrateDb();

Bun.serve({
  port: PORT,
  idleTimeout: 60, // Claude API calls can take up to ~30s
  routes: {
    // Auth
    "/api/v1/auth/register": wrapMethods({ POST: handleRegister }),
    "/api/v1/auth/login": wrapMethods({ POST: handleLogin }),
    "/api/v1/auth/refresh": wrapMethods({ POST: handleRefresh }),
    "/api/v1/auth/logout": wrapMethods({ POST: handleLogout }),

    // Users
    "/api/v1/users/me": wrapMethods({ GET: handleGetMe, PATCH: handlePatchMe }),
    "/api/v1/users/me/basic-info": wrapMethods({ POST: handlePostBasicInfo }),
    "/api/v1/users/me/onboarding/mirror-visited": wrapMethods({ POST: handleMarkMirrorVisited }),
    "/api/v1/users/me/onboarding/complete": wrapMethods({ POST: handleCompleteOnboarding }),

    // Partners
    "/api/v1/partners": wrapMethods({ GET: handleGetPartners }),
    "/api/v1/partners/me": wrapMethods({ GET: handleGetCurrentPartner }),
    "/api/v1/partners/select": wrapMethods({ PUT: handleSelectPartner }),
    "/api/v1/partners/speech-tone": wrapMethods({ PATCH: handleUpdateSpeechTone }),

    // Conversations
    "/api/v1/conversations": wrapMethods({ POST: handleCreateConversation }),
    "/api/v1/conversations/:id/messages": wrapMethods({
      GET: handleGetMessages,
      POST: handlePostMessage,
    }),

    // Journals
    "/api/v1/journals/prompt": wrapMethods({ GET: handleGetJournalPrompt }),
    "/api/v1/journals/tree/nodes/:nodeId": wrapMethods({ GET: handleGetJournalsByTreeNode }),
    "/api/v1/journals/tree": wrapMethods({ GET: handleGetJournalTree }),
    "/api/v1/journals": wrapMethods({ GET: handleGetJournals, POST: handleCreateJournal }),
    "/api/v1/journals/:id": wrapMethods({
      GET: handleGetJournal,
      PATCH: handleUpdateJournal,
      DELETE: handleDeleteJournal,
    }),

    // Mirror
    "/api/v1/mirror": wrapMethods({ GET: handleGetMirror, PATCH: handleUpdateMirrorBase }),
    "/api/v1/mirror/tags": wrapMethods({
      POST: handleAddMirrorTag,
      PUT: handleUpdateMirrorTags,
    }),
    "/api/v1/mirror/tags/:id": wrapMethods({ DELETE: handleRemoveMirrorTag }),
    "/api/v1/mirror/tags/:id/confirm": wrapMethods({ POST: handleConfirmMirrorTag }),

    // Fortune
    "/api/v1/fortune/today": wrapMethods({ GET: handleGetTodayFortune }),
    "/api/v1/fortune/today/view": wrapMethods({ POST: handleViewTodayFortune }),
    "/api/v1/fortune/monthly": wrapMethods({ GET: handleGetMonthlyFortune }),
    "/api/v1/fortune/yearly": wrapMethods({ GET: handleGetYearlyFortune }),

    // Scroll
    "/api/v1/scroll": wrapMethods({ GET: handleGetScroll }),
    "/api/v1/scroll/init": wrapMethods({ POST: handleInitScroll }),
    "/api/v1/scroll/chapters": wrapMethods({ GET: handleGetScrollChapters }),
    "/api/v1/scroll/chapters/:id": wrapMethods({ GET: handleGetScrollChapter }),
    "/api/v1/scroll/trigger": wrapMethods({ POST: handleTriggerScroll }),
    "/api/v1/scroll/pages": wrapMethods({ GET: handleGetScrollPages }),
    "/api/v1/scroll/pages/:pageId": wrapMethods({ GET: handleGetScrollPage }),
    "/api/v1/scroll/pages/:id/reaction": wrapMethods({ POST: handlePageReaction }),

    // Memory
    "/api/v1/memory": wrapMethods({ GET: handleGetMemory, DELETE: handleDeleteAllMemory }),
    "/api/v1/memory/:id": wrapMethods({ DELETE: handleDeleteMemory }),

    // Notifications
    "/api/v1/notifications/unread-count": wrapMethods({ GET: handleGetUnreadCount }),
    "/api/v1/notifications/settings": wrapMethods({
      GET: handleGetNotificationSettings,
      PATCH: handleUpdateNotificationSettings,
    }),
    "/api/v1/notifications": wrapMethods({ GET: handleGetNotifications }),
    "/api/v1/notifications/:id/read": wrapMethods({ PATCH: handleMarkNotificationRead }),

    // CSS design tokens served from source
    "/styles/tokens.css": async () => {
      const file = Bun.file("./apps/web/src/styles/tokens.css");
      return new Response(file, { headers: { "Content-Type": "text/css" } });
    },

    // Static assets
    "/assets/*": async (req) => {
      const url = new URL(req.url);
      const filePath = `./dist${url.pathname}`;
      const file = Bun.file(filePath);
      if (!(await file.exists())) {
        return new Response("Not found", { status: 404 });
      }
      const ext = filePath.split(".").pop() ?? "";
      const mimeTypes: Record<string, string> = {
        js: "text/javascript",
        vue: "text/javascript",
        css: "text/css",
        png: "image/png",
        jpg: "image/jpeg",
        svg: "image/svg+xml",
        woff2: "font/woff2",
        woff: "font/woff",
      };
      const contentType = mimeTypes[ext] ?? "application/octet-stream";
      return new Response(file, { headers: { "Content-Type": contentType } });
    },

    // SSR catch-all — but unmatched /api/v1/* must 404 instead of falling through to HTML
    "/*": async (req) => {
      const url = new URL(req.url);
      if (url.pathname.startsWith("/api/v1/")) {
        return Response.json(
          {
            ok: false,
            error: {
              code: "NOT_FOUND",
              message: `No route: ${req.method} ${url.pathname}`,
            },
          },
          { status: 404 }
        );
      }
      return ssrHandler(req);
    },
  },
  development: {
    hmr: true,
    console: true,
  },
});
