// apps/server/ssr-app.ts — SSR handler for Bun.serve catch-all route
//
// ADR: For MVP Phase 1, we return an HTML shell and let client.ts handle
// full hydration. True SSR with Vue renderToString + SFC compilation
// (bun-plugin-vue) is wired up in Phase 3 when all page components exist.
// The shell already inlines window.__PINIA_STATE__ = {} so that the client
// hydration path works without any SSR state mismatch.

/**
 * SSR handler for Bun.serve catch-all route.
 * Returns an HTML shell that triggers client-side hydration via client.js.
 */
export async function ssrHandler(_req: Request): Promise<Response> {
  const html = buildShell();
  return new Response(html, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

function buildShell(): string {
  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>마음챙김 포춘텔러</title>
  <link rel="stylesheet" href="/assets/client.css" />
</head>
<body>
  <div id="app"></div>
  <script>window.__PINIA_STATE__ = {};</script>
  <script type="module" src="/assets/client.js"></script>
</body>
</html>`;
}
