// apps/server/middleware/error.ts — common error handler

import type { ErrorCode } from "@wrtn/shared";

/**
 * Wraps a route handler to catch unhandled errors and return a structured JSON response.
 * Route handlers may throw a Response object to short-circuit with a specific status/body
 * (e.g., verifyAuth throws a 401 Response).
 */
export function withErrorHandler<TReq extends Request>(
  handler: (req: TReq) => Promise<Response>
): (req: TReq) => Promise<Response> {
  return async (req: TReq) => {
    try {
      return await handler(req);
    } catch (err) {
      if (err instanceof Response) {
        return err;
      }

      const code: ErrorCode = "INTERNAL_ERROR";
      const message =
        process.env.NODE_ENV === "development" && err instanceof Error
          ? err.message
          : "An unexpected error occurred";

      console.error("[ERROR]", err instanceof Error ? err.message : String(err));

      return Response.json({ ok: false, error: { code, message } }, { status: 500 });
    }
  };
}

/**
 * Wraps every method handler in a Bun.serve method-router object with withErrorHandler.
 * Use at route registration sites so thrown Response objects (e.g., 401 from verifyAuth)
 * are returned to the client instead of bubbling to Bun's default 500 page.
 *
 * Generic over the handler shape so Bun's BunRequest<Path> with params/cookies is preserved.
 */
// biome-ignore lint/suspicious/noExplicitAny: handler shape varies per route
export function wrapMethods<H extends Record<string, (req: any) => Promise<Response>>>(
  handlers: H
): H {
  // biome-ignore lint/suspicious/noExplicitAny: see above
  const out: Record<string, (req: any) => Promise<Response>> = {};
  for (const [method, h] of Object.entries(handlers)) {
    out[method] = withErrorHandler(h);
  }
  return out as H;
}

/**
 * Generates a standard ok:true API success response.
 */
export function apiSuccess<T>(data: T, status = 200): Response {
  return Response.json({ ok: true, data }, { status });
}

/**
 * Generates a standard ok:false API error response.
 */
export function apiError(code: ErrorCode, message: string, status = 400): Response {
  return Response.json({ ok: false, error: { code, message } }, { status });
}
