import { createPinia } from "pinia";
import type { StateTree } from "pinia";
// apps/web/src/client.ts — browser hydration entry point
import { createSSRApp } from "vue";
import { createRouter, createWebHistory } from "vue-router";
import App from "./App.vue";
import { routes } from "./router/index";

declare global {
  interface Window {
    __PINIA_STATE__: Record<string, StateTree>;
  }
}

const pinia = createPinia();

// Restore SSR-serialized Pinia state (window.__PINIA_STATE__ injected by ssrHandler)
if (typeof window !== "undefined" && window.__PINIA_STATE__) {
  pinia.state.value = window.__PINIA_STATE__;
}

const app = createSSRApp(App);
const router = createRouter({
  history: createWebHistory(),
  routes,
});

app.use(pinia);
app.use(router);

router.isReady().then(() => {
  app.mount("#app");
});
