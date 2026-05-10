import { migrateDb } from "./db/migrate";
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
  handleUpdateJournal,
} from "./routes/journals";
import { handleDeleteMemory, handleGetMemory } from "./routes/memory";
import {
  handleAddMirrorTag,
  handleConfirmMirrorTag,
  handleGetMirror,
  handleRemoveMirrorTag,
  handleUpdateMirrorBase,
  handleUpdateMirrorTags,
} from "./routes/mirror";
import {
  handleGetNotifications,
  handleGetUnreadCount,
  handleMarkNotificationRead,
} from "./routes/notifications";
import { handleGetPartners, handleSelectPartner, handleUpdateSpeechTone } from "./routes/partners";
import {
  handleGetScroll,
  handleGetScrollChapter,
  handlePageReaction,
  handleTriggerScroll,
} from "./routes/scroll";
import { handleGetMe, handlePatchMe, handlePostBasicInfo } from "./routes/users";
import { ssrHandler } from "./ssr-app";

const PORT = Number(process.env.PORT ?? 3000);

// Run migrations on startup
await migrateDb();

Bun.serve({
  port: PORT,
  routes: {
    // Auth
    "/api/v1/auth/register": { POST: handleRegister },
    "/api/v1/auth/login": { POST: handleLogin },
    "/api/v1/auth/refresh": { POST: handleRefresh },
    "/api/v1/auth/logout": { POST: handleLogout },

    // Users
    "/api/v1/users/me": { GET: handleGetMe, PATCH: handlePatchMe },
    "/api/v1/users/me/basic-info": { POST: handlePostBasicInfo },

    // Partners
    "/api/v1/partners": { GET: handleGetPartners },
    "/api/v1/partners/select": { PUT: handleSelectPartner },
    "/api/v1/partners/speech-tone": { PATCH: handleUpdateSpeechTone },

    // Conversations
    "/api/v1/conversations": { POST: handleCreateConversation },
    "/api/v1/conversations/:id/messages": {
      GET: handleGetMessages,
      POST: handlePostMessage,
    },

    // Journals
    "/api/v1/journals/prompt": { GET: handleGetJournalPrompt },
    "/api/v1/journals/tree": { GET: handleGetJournalTree },
    "/api/v1/journals": { GET: handleGetJournals, POST: handleCreateJournal },
    "/api/v1/journals/:id": {
      GET: handleGetJournal,
      PATCH: handleUpdateJournal,
      DELETE: handleDeleteJournal,
    },

    // Mirror
    "/api/v1/mirror": { GET: handleGetMirror, PATCH: handleUpdateMirrorBase },
    "/api/v1/mirror/tags": { POST: handleAddMirrorTag, PUT: handleUpdateMirrorTags },
    "/api/v1/mirror/tags/:id": { DELETE: handleRemoveMirrorTag },
    "/api/v1/mirror/tags/:id/confirm": { POST: handleConfirmMirrorTag },

    // Fortune
    "/api/v1/fortune/today": { GET: handleGetTodayFortune },
    "/api/v1/fortune/today/view": { POST: handleViewTodayFortune },
    "/api/v1/fortune/monthly": { GET: handleGetMonthlyFortune },
    "/api/v1/fortune/yearly": { GET: handleGetYearlyFortune },

    // Scroll
    "/api/v1/scroll": { GET: handleGetScroll },
    "/api/v1/scroll/chapters/:id": { GET: handleGetScrollChapter },
    "/api/v1/scroll/trigger": { POST: handleTriggerScroll },
    "/api/v1/scroll/pages/:id/reaction": { POST: handlePageReaction },

    // Memory
    "/api/v1/memory": { GET: handleGetMemory },
    "/api/v1/memory/:id": { DELETE: handleDeleteMemory },

    // Notifications
    "/api/v1/notifications/unread-count": { GET: handleGetUnreadCount },
    "/api/v1/notifications": { GET: handleGetNotifications },
    "/api/v1/notifications/:id/read": { PATCH: handleMarkNotificationRead },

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

    // SSR catch-all
    "/*": ssrHandler,
  },
  development: {
    hmr: true,
    console: true,
  },
});
