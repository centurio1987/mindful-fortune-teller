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

// Global auth guard — unauthenticated users are redirected to /splash
// /splash and /onboarding/* are public (no auth required)
const PUBLIC_PATHS = ["/splash", "/onboarding"];
router.beforeEach((to) => {
  const authStore = useAuthStore();
  const isPublic = PUBLIC_PATHS.some((p) => to.path === p || to.path.startsWith(`${p}/`));
  if (!authStore.isLoggedIn && !isPublic) {
    return "/splash";
  }
});

app.use(router);

router.isReady().then(() => {
  app.mount("#app");
});
