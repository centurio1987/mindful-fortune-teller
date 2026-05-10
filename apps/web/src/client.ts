import { createPinia } from "pinia";
import type { StateTree } from "pinia";
// apps/web/src/client.ts — browser hydration entry point
import { createSSRApp } from "vue";
import { createRouter, createWebHistory } from "vue-router";
import App from "./App.vue";
import AppHeader from "./components/AppHeader.vue";
import BottomNav from "./components/BottomNav.vue";
import ChangeNotificationToast from "./components/ChangeNotificationToast.vue";
import ChatBubble from "./components/ChatBubble.vue";
import DynamicPrompt from "./components/DynamicPrompt.vue";
import EmotionPalette from "./components/EmotionPalette.vue";
import FortuneCard from "./components/FortuneCard.vue";
import JournalEditor from "./components/JournalEditor.vue";
import JournalEntryCard from "./components/JournalEntryCard.vue";
import LoadingSpinner from "./components/LoadingSpinner.vue";
import MirrorAreaCard from "./components/MirrorAreaCard.vue";
import MirrorView from "./components/MirrorView.vue";
import Modal from "./components/Modal.vue";
import PartnerAvatar from "./components/PartnerAvatar.vue";
import PartnerAvatarBackground from "./components/PartnerAvatarBackground.vue";
import ScrollChapterCard from "./components/ScrollChapterCard.vue";
import ScrollPageBody from "./components/ScrollPageBody.vue";
import TarotCardFlip from "./components/TarotCardFlip.vue";
import Toast from "./components/Toast.vue";
import { ko } from "./copy/ko";
import { routes } from "./router/index";
import { useAuthStore } from "./stores/auth";
import { useUserStore } from "./stores/user";

declare global {
  interface Window {
    __PINIA_STATE__: Record<string, StateTree>;
  }
}

const pinia = createPinia();

if (typeof window !== "undefined" && window.__PINIA_STATE__) {
  pinia.state.value = window.__PINIA_STATE__;
}

const app = createSSRApp(App);
const router = createRouter({
  history: createWebHistory(),
  routes,
});

// Global components — available in all page templates without explicit import
app.component("AppHeader", AppHeader);
app.component("BottomNav", BottomNav);
app.component("ChangeNotificationToast", ChangeNotificationToast);
app.component("ChatBubble", ChatBubble);
app.component("DynamicPrompt", DynamicPrompt);
app.component("EmotionPalette", EmotionPalette);
app.component("FortuneCard", FortuneCard);
app.component("JournalEditor", JournalEditor);
app.component("JournalEntryCard", JournalEntryCard);
app.component("LoadingSpinner", LoadingSpinner);
app.component("MirrorAreaCard", MirrorAreaCard);
app.component("MirrorView", MirrorView);
app.component("Modal", Modal);
app.component("PartnerAvatar", PartnerAvatar);
app.component("PartnerAvatarBackground", PartnerAvatarBackground);
app.component("ScrollChapterCard", ScrollChapterCard);
app.component("ScrollPageBody", ScrollPageBody);
app.component("TarotCardFlip", TarotCardFlip);
app.component("Toast", Toast);

// ko copy accessible as `ko` in all templates via globalProperties
app.config.globalProperties.ko = ko;

app.use(pinia);

// Global auth guard — unauthenticated users are redirected to /splash.
// 로그인된 사용자에 대해서는 S-FC §이탈·재개 정책을 강제: 미완 사용자가 보호된 화면으로
// 직접 진입하면 저장된 onboardingStep으로 보내고, 완료 사용자가 온보딩 경로로 들어가면 /today로.
// /splash와 /onboarding/register는 항상 공개. 그 외 /onboarding/* 는 *온보딩 진행 중* 사용자만.
const ALWAYS_PUBLIC = ["/splash", "/onboarding/register"];

function resolveOnboardingRoute(step: string | null, mirrorVisited: boolean): string {
  if (!step || step === "completed") return "/today";
  if (step === "mirror") return mirrorVisited ? "/today" : "/onboarding/mirror-init";
  const map: Record<string, string> = {
    partner_select: "/onboarding/partner",
    intimacy: "/onboarding/intimacy",
    basic_info: "/onboarding/basic-info",
  };
  return map[step] ?? "/onboarding/partner";
}

router.beforeEach((to) => {
  const authStore = useAuthStore();
  const userStore = useUserStore();

  const isAlwaysPublic = ALWAYS_PUBLIC.some(
    (p) => to.path === p || to.path.startsWith(`${p}/`)
  );
  if (isAlwaysPublic) return;

  const isOnboardingPath = to.path.startsWith("/onboarding/");

  if (!authStore.isLoggedIn) {
    // 로그인 안 된 사용자는 splash로. /onboarding/* 도 마찬가지 (register 페이지에서 흘러들어감)
    if (!isOnboardingPath) return "/splash";
    return;
  }

  // 로그인 사용자: 온보딩 단계 정보가 store에 없으면 분기 보류 (Splash가 채운다)
  const step = userStore.onboardingStep;
  if (!step) return;

  const isCompleted = step === "completed" || (step === "mirror" && userStore.mirrorOnboardingVisited);

  if (isCompleted && isOnboardingPath) {
    // 완료 사용자가 온보딩 경로로 회귀 시도 → 메인으로
    return "/today";
  }

  if (!isCompleted && !isOnboardingPath) {
    // 미완 사용자가 보호 경로 직접 진입 → 저장된 단계로 재개
    return resolveOnboardingRoute(step, userStore.mirrorOnboardingVisited);
  }
});

app.use(router);

router.isReady().then(() => {
  app.mount("#app");
});
