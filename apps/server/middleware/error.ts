// apps/server/middleware/error.ts — common error handler

import type { ErrorCode } from "@wrtn/shared";

/**
 * Wraps a route handler to catch unhandled errors and return a structured JSON response.
 * Route handlers may throw a Response object to short-circuit with a specific status/body.
 */
export function withErrorHandler(
  handler: (req: Request) => Promise<Response>
): (req: Request) => Promise<Response> {
  return async (req: Request) => {
    try {
      return await handler(req);
    } catch (err) {
      // Route handlers throw Response to short-circuit (e.g., auth errors)
      if (err instanceof Response) {
        return err;
      }

      const code: ErrorCode = "INTERNAL_ERROR";
      const message =
        process.env.NODE_ENV === "development" && err instanceof Error
          ? err.message
          : "An unexpected error occurred";

      // Never log secret values — only log safe error info
      console.error("[ERROR]", err instanceof Error ? err.message : String(err));

      return Response.json({ ok: false, error: { code, message } }, { status: 500 });
    }
  };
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
