// apps/web/src/router/index.ts — Vue Router definition (P001~P034)
import { type RouteRecordRaw, createRouter, createWebHistory } from "vue-router";

export const routes: RouteRecordRaw[] = [
  // Root redirect
  { path: "/", redirect: "/today" },

  // ── Onboarding (P001~P009) ──────────────────────────────────────────────
  {
    path: "/splash",
    component: () => import("../pages/onboarding/SplashPage.vue"),
    // P001: app splash
  },
  {
    path: "/onboarding/partner",
    component: () => import("../pages/onboarding/PartnerSelectPage.vue"),
    // P002: partner selection
  },
  {
    path: "/onboarding/intimacy",
    component: () => import("../pages/onboarding/IntimacyPage.vue"),
    // P003: formal vs casual speech
  },
  {
    path: "/onboarding/greeting",
    component: () => import("../pages/onboarding/GreetingPage.vue"),
    // P004: first greeting
  },
  {
    path: "/onboarding/basic-info",
    component: () => import("../pages/onboarding/BasicInfoPage.vue"),
    // P005: name, birthdate, gender
  },
  {
    path: "/onboarding/mirror-init",
    component: () => import("../pages/onboarding/MirrorInitPage.vue"),
    // P006: initial mirror tags
  },
  {
    path: "/onboarding/first-fortune",
    component: () => import("../pages/onboarding/FirstFortunePage.vue"),
    // P007: first fortune reveal
  },
  {
    path: "/onboarding/scroll-intro",
    component: () => import("../pages/onboarding/ScrollIntroPage.vue"),
    // P008: scroll intro
  },
  {
    path: "/onboarding/guide",
    component: () => import("../pages/onboarding/GuidePage.vue"),
    // P009: guide + notification permission
  },

  // ── Home (P010) ─────────────────────────────────────────────────────────
  {
    path: "/today",
    component: () => import("../pages/HomePage.vue"),
    // P010: main home — today's fortune headline + partner greeting
  },

  // ── Fortune (P011~P014) ─────────────────────────────────────────────────
  {
    path: "/fortune",
    component: () => import("../pages/fortune/FortuneListPage.vue"),
    // P011: fortune list (daily/monthly/yearly tabs)
  },
  {
    path: "/fortune/daily",
    component: () => import("../pages/fortune/DailyFortunePage.vue"),
    // P012: daily fortune reveal
  },
  {
    path: "/fortune/monthly",
    component: () => import("../pages/fortune/MonthlyFortunePage.vue"),
    // P013: monthly fortune
  },
  {
    path: "/fortune/yearly",
    component: () => import("../pages/fortune/YearlyFortunePage.vue"),
    // P014: yearly fortune
  },

  // ── Soulmate (P015~P017) ────────────────────────────────────────────────
  {
    path: "/soulmate",
    component: () => import("../pages/soulmate/SoulmatePage.vue"),
    // P015: partner chat
  },
  {
    path: "/soulmate/fortune-chat",
    component: () => import("../pages/soulmate/FortuneChatPage.vue"),
    // P016: fortune-based conversation
  },
  {
    path: "/soulmate/safety",
    component: () => import("../pages/soulmate/SafetyPage.vue"),
    // P017: safety intercept — 1393 hotline
  },

  // ── Journal (P018~P022) ─────────────────────────────────────────────────
  {
    path: "/journal",
    component: () => import("../pages/journal/JournalListPage.vue"),
    // P018: journal list
  },
  {
    path: "/journal/new",
    component: () => import("../pages/journal/JournalEditorPage.vue"),
    // P019: new journal entry editor
  },
  {
    path: "/journal/:id",
    component: () => import("../pages/journal/JournalDetailPage.vue"),
    // P020: journal detail
  },
  {
    path: "/journal/tree",
    component: () => import("../pages/journal/JournalTreePage.vue"),
    // P021: keyword tree
  },
  {
    path: "/journal/tool/:toolType",
    component: () => import("../pages/journal/ToolEditorPage.vue"),
    // P022: tool-specific editor (letter, self_compassion, value_clarification)
  },

  // ── Mirror (P023~P024) ──────────────────────────────────────────────────
  {
    path: "/mirror",
    component: () => import("../pages/mirror/MirrorViewPage.vue"),
    // P023: mirror view — 5 areas
  },
  {
    path: "/mirror/edit",
    component: () => import("../pages/mirror/MirrorEditPage.vue"),
    // P024: mirror edit — add/remove tags per area
  },

  // ── Scroll (P025~P028) ──────────────────────────────────────────────────
  {
    path: "/scroll",
    component: () => import("../pages/scroll/ScrollMainPage.vue"),
    // P025: scroll main — time flows top→bottom
  },
  {
    path: "/scroll/chapters",
    component: () => import("../pages/scroll/ChaptersPage.vue"),
    // P026: chapter list
  },
  {
    path: "/scroll/:chapterId/:pageId",
    component: () => import("../pages/scroll/PageDetailPage.vue"),
    // P027: scroll page detail
  },
  {
    path: "/scroll/reflection",
    component: () => import("../pages/scroll/ReflectionPage.vue"),
    // P028: 3-branch reflection (maintain/change/ambiguous)
  },

  // ── Settings (P029~P034) ────────────────────────────────────────────────
  {
    path: "/settings",
    component: () => import("../pages/settings/SettingsPage.vue"),
    // P029: settings main
  },
  {
    path: "/settings/notifications",
    component: () => import("../pages/settings/NotificationSettingsPage.vue"),
    // P030: notification settings
  },
  {
    path: "/settings/basic-info",
    component: () => import("../pages/settings/BasicInfoEditPage.vue"),
    // P031: basic info edit
  },
  {
    path: "/settings/partner",
    component: () => import("../pages/settings/PartnerInfoPage.vue"),
    // P032: partner info + speech tone
  },
  {
    path: "/settings/memory",
    component: () => import("../pages/settings/MemoryManagementPage.vue"),
    // P033: AI memory management
  },
  {
    path: "/settings/accessibility",
    component: () => import("../pages/settings/AccessibilityPage.vue"),
    // P034: accessibility settings
  },
];

export const router = createRouter({
  history: createWebHistory(),
  routes,
});

export default router;
