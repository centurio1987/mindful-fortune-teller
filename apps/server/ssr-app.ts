// apps/server/ssr-app.ts — SSR catch-all for Bun.serve (CSR-fallback shell).
//
// ADR — see rules/architecture.md "# 개정 §SSR 폴백 결정.v1":
// MVP 일정 안에서 bun-plugin-vue 서버 컴파일을 안정화할 시간이 없어, 첫 화면을
// 빈 HTML 셸로 응답하고 클라이언트 번들(/assets/client.js)이 전체 렌더를 담당한다.
// 사실상 CSR SPA와 동일한 사용자 경험. window.__PINIA_STATE__ = {}는 client.ts의
// 하이드레이션 분기가 변수 존재를 가정하기 때문에 인라인한다. 진짜 SSR로 전환할
// 때는 architecture.md "# 개정" 섹션에 v2를 append한 뒤 본 함수를 수정한다.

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
  <link rel="stylesheet" href="/styles/tokens.css" />
</head>
<body>
  <div id="app"></div>
  <script>window.__PINIA_STATE__ = {};</script>
  <script type="module" src="/assets/client.js"></script>
</body>
</html>`;
}
