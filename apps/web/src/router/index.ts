// apps/web/src/router/index.ts — Vue Router definition (P001~P034)
import { type RouteRecordRaw, createRouter, createWebHistory } from "vue-router";

import BasicInfoPage from "../pages/onboarding/BasicInfoPage.vue";
import FirstFortunePage from "../pages/onboarding/FirstFortunePage.vue";
import GreetingPage from "../pages/onboarding/GreetingPage.vue";
import GuidePage from "../pages/onboarding/GuidePage.vue";
import IntimacyPage from "../pages/onboarding/IntimacyPage.vue";
import MirrorInitPage from "../pages/onboarding/MirrorInitPage.vue";
import PartnerSelectPage from "../pages/onboarding/PartnerSelectPage.vue";
import RegisterPage from "../pages/onboarding/RegisterPage.vue";
import ScrollIntroPage from "../pages/onboarding/ScrollIntroPage.vue";
import SplashPage from "../pages/onboarding/SplashPage.vue";

import HomePage from "../pages/HomePage.vue";

import DailyFortunePage from "../pages/fortune/DailyFortunePage.vue";
import FortuneListPage from "../pages/fortune/FortuneListPage.vue";
import MonthlyFortunePage from "../pages/fortune/MonthlyFortunePage.vue";
import YearlyFortunePage from "../pages/fortune/YearlyFortunePage.vue";

import FortuneChatPage from "../pages/soulmate/FortuneChatPage.vue";
import SafetyPage from "../pages/soulmate/SafetyPage.vue";
import SoulmatePage from "../pages/soulmate/SoulmatePage.vue";

import JournalDetailPage from "../pages/journal/JournalDetailPage.vue";
import JournalEditorPage from "../pages/journal/JournalEditorPage.vue";
import JournalListPage from "../pages/journal/JournalListPage.vue";
import JournalTreePage from "../pages/journal/JournalTreePage.vue";
import ToolEditorPage from "../pages/journal/ToolEditorPage.vue";

import MirrorEditPage from "../pages/mirror/MirrorEditPage.vue";
import MirrorViewPage from "../pages/mirror/MirrorViewPage.vue";

import ChaptersPage from "../pages/scroll/ChaptersPage.vue";
import PageDetailPage from "../pages/scroll/PageDetailPage.vue";
import ReflectionPage from "../pages/scroll/ReflectionPage.vue";
import ScrollMainPage from "../pages/scroll/ScrollMainPage.vue";

import AccessibilityPage from "../pages/settings/AccessibilityPage.vue";
import BasicInfoEditPage from "../pages/settings/BasicInfoEditPage.vue";
import MemoryManagementPage from "../pages/settings/MemoryManagementPage.vue";
import NotificationSettingsPage from "../pages/settings/NotificationSettingsPage.vue";
import PartnerInfoPage from "../pages/settings/PartnerInfoPage.vue";
import SettingsPage from "../pages/settings/SettingsPage.vue";

export const routes: RouteRecordRaw[] = [
  // Root redirect
  { path: "/", redirect: "/splash" },

  // ── Onboarding (P001~P009) ──────────────────────────────────────────────
  { path: "/splash", component: SplashPage, meta: { public: true } },
  { path: "/onboarding/register", component: RegisterPage, meta: { public: true } },
  { path: "/onboarding/partner", component: PartnerSelectPage },
  { path: "/onboarding/intimacy", component: IntimacyPage },
  { path: "/onboarding/greeting", component: GreetingPage },
  { path: "/onboarding/basic-info", component: BasicInfoPage },
  { path: "/onboarding/mirror-init", component: MirrorInitPage },
  { path: "/onboarding/first-fortune", component: FirstFortunePage },
  { path: "/onboarding/scroll-intro", component: ScrollIntroPage },
  { path: "/onboarding/guide", component: GuidePage },

  // ── Home (P010) ─────────────────────────────────────────────────────────
  { path: "/today", component: HomePage },

  // ── Fortune (P011~P014): FortuneListPage wraps sub-pages via RouterView ──
  {
    path: "/fortune",
    component: FortuneListPage,
    children: [
      // Default child: redirect to daily (absolute path required in Vue Router 4 nested routes)
      { path: "", redirect: "/fortune/daily" },
      { path: "daily", component: DailyFortunePage },
      { path: "monthly", component: MonthlyFortunePage },
      { path: "yearly", component: YearlyFortunePage },
    ],
  },

  // ── Soulmate (P015~P017) ────────────────────────────────────────────────
  { path: "/soulmate", component: SoulmatePage },
  { path: "/soulmate/fortune-chat", component: FortuneChatPage },
  { path: "/soulmate/safety", component: SafetyPage },

  // ── Journal (P018~P022) ─────────────────────────────────────────────────
  { path: "/journal", component: JournalListPage },
  // /journal/new must be before /journal/:id to avoid param collision
  { path: "/journal/new", component: JournalEditorPage },
  { path: "/journal/tree", component: JournalTreePage },
  { path: "/journal/tool/:toolType", component: ToolEditorPage },
  { path: "/journal/:id", component: JournalDetailPage },

  // ── Mirror (P023~P024) ──────────────────────────────────────────────────
  { path: "/mirror", component: MirrorViewPage },
  { path: "/mirror/edit", component: MirrorEditPage },

  // ── Scroll (P025~P028) ──────────────────────────────────────────────────
  { path: "/scroll", component: ScrollMainPage },
  // /scroll/chapters and /scroll/reflection must be before /:chapterId/:pageId
  { path: "/scroll/chapters", component: ChaptersPage },
  { path: "/scroll/reflection", component: ReflectionPage },
  { path: "/scroll/:chapterId/:pageId", component: PageDetailPage },

  // ── Settings (P029~P034) ────────────────────────────────────────────────
  { path: "/settings", component: SettingsPage },
  { path: "/settings/notifications", component: NotificationSettingsPage },
  { path: "/settings/basic-info", component: BasicInfoEditPage },
  { path: "/settings/partner", component: PartnerInfoPage },
  { path: "/settings/memory", component: MemoryManagementPage },
  { path: "/settings/accessibility", component: AccessibilityPage },
];

export const router = createRouter({
  history: createWebHistory(),
  routes,
});

// NOTE: The actual auth guard is in apps/web/src/client.ts (beforeEach hook)
// because client.ts creates a new router instance from the shared routes array.
// Changes to auth guard logic should be made in client.ts.

export default router;
