
Default to using Bun instead of Node.js.

- Use `bun <file>` instead of `node <file>` or `ts-node <file>`
- Use `bun test` instead of `jest` or `vitest`
- Use `bun build <file.html|file.ts|file.css>` instead of `webpack` or `esbuild`
- Use `bun install` instead of `npm install` or `yarn install` or `pnpm install`
- Use `bun run <script>` instead of `npm run <script>` or `yarn run <script>` or `pnpm run <script>`
- Use `bunx <package> <command>` instead of `npx <package> <command>`
- Bun automatically loads .env, so don't use dotenv.

## APIs

- `Bun.serve()` supports WebSockets, HTTPS, and routes. Don't use `express`.
- `bun:sqlite` for SQLite. Don't use `better-sqlite3`.
- `Bun.redis` for Redis. Don't use `ioredis`.
- `Bun.sql` for Postgres. Don't use `pg` or `postgres.js`.
- `WebSocket` is built-in. Don't use `ws`.
- Prefer `Bun.file` over `node:fs`'s readFile/writeFile
- Bun.$`ls` instead of execa.

## Testing

Use `bun test` to run tests.

```ts#index.test.ts
import { test, expect } from "bun:test";

test("hello world", () => {
  expect(1).toBe(1);
});
```

## Frontend

**Vue 3 + Bun**을 채택한다. Vite는 사용하지 않는다.

- 프레임워크: **Vue 3** (Composition API + `<script setup lang="ts">`)
- 번들러: **Bun.build()** (bun-plugin-vue로 SFC 컴파일)
- 서버: **Bun.serve()** — SSR + API를 단일 프로세스에서 처리
- 스타일: **Vanilla CSS** (CSS 변수 기반 디자인 토큰)
- 상태관리: **Pinia** (프로젝트 시작부터 사용)

### SSR 서버 패턴

```ts#apps/server/main.ts
import { renderToString } from "vue/server-renderer";
import { createSSRApp } from "./ssr-app";   // createSSRApp 팩토리

Bun.serve({
  routes: {
    // SSR — 모든 페이지 진입점
    "/": async (req) => {
      const { app, pinia } = createSSRApp();
      const html = await renderToString(app);
      const state = JSON.stringify(pinia.state.value);
      return new Response(
        `<!DOCTYPE html>
        <html lang="ko">
          <head><meta charset="UTF-8" /><title>마음챙김 포춘텔러</title>
          <link rel="stylesheet" href="/assets/style.css" /></head>
          <body>
            <div id="app">${html}</div>
            <script>window.__PINIA_STATE__=${state}</script>
            <script type="module" src="/assets/client.js"></script>
          </body>
        </html>`,
        { headers: { "Content-Type": "text/html; charset=utf-8" } }
      );
    },

    // 정적 에셋 서빙
    "/assets/:file": async (req) => {
      const file = Bun.file(`./dist/${req.params.file}`);
      return new Response(file);
    },

    // REST API — 도메인별 라우트 모듈에서 주입
    "/api/v1/*": apiRouter,
  },
  development: process.env.NODE_ENV !== "production",
});
```

### 클라이언트 진입점 (하이드레이션)

```ts#apps/web/src/client.ts
import { createSSRApp } from "vue";
import { createPinia } from "pinia";
import App from "./App.vue";
import router from "./router";

const pinia = createPinia();
// SSR 상태 복원
if (window.__PINIA_STATE__) {
  pinia.state.value = window.__PINIA_STATE__;
}

const app = createSSRApp(App);
app.use(router).use(pinia).mount("#app");
```

### SFC 예시

```vue#apps/web/src/pages/TodayPage.vue
<script setup lang="ts">
import { useTodayFortune } from "@/composables/useTodayFortune";

const { fortune, reveal } = useTodayFortune();
</script>

<template>
  <div class="today-page">
    <FortuneCard :fortune="fortune" @reveal="reveal" />
  </div>
</template>

<style scoped>
.today-page {
  background: var(--color-mystic-bg);
}
</style>
```

### 빌드

```sh
# 클라이언트 번들 빌드 (bun-plugin-vue 필요)
bun build apps/web/src/client.ts --outdir dist/assets --target browser

# 개발 서버 (HMR은 Bun.serve dev 모드 활용)
bun --hot apps/server/main.ts
```

For more information, read the Bun API docs in `node_modules/bun-types/docs/**.mdx`.

## Imported Claude Cowork project instructions
