/** 전체 에러 코드 유니온 (design/api-spec.md 기준) */
export type ErrorCode =
  // Auth
  | "INVALID_INPUT"
  | "EMAIL_ALREADY_EXISTS"
  | "INVALID_CREDENTIALS"
  | "INVALID_REFRESH_TOKEN"
  | "AUTH_MISSING"
  | "AUTH_INVALID"
  | "AUTH_EXPIRED"
  // Partners
  | "PARTNER_NOT_FOUND"
  | "PARTNER_ALREADY_SELECTED"
  // Conversations
  | "CONVERSATION_NOT_FOUND"
  | "CONVERSATION_ENDED"
  // Journals
  | "JOURNAL_NOT_FOUND"
  // Mirror
  | "MIRROR_TAG_NOT_FOUND"
  | "MIRROR_AREA_INVALID"
  // Fortune
  | "FORTUNE_NOT_FOUND"
  | "INVALID_DATE"
  // Scroll
  | "SCROLL_NOT_FOUND"
  | "PROLOGUE_ALREADY_EXISTS"
  | "PROLOGUE_REQUIRED"
  | "USER_CONFIRMATION_REQUIRED"
  | "SCROLL_PAGE_NOT_FOUND"
  // Memory
  | "MEMORY_NOT_FOUND"
  // Notifications
  | "NOTIFICATION_NOT_FOUND"
  // Common
  | "NOT_FOUND"
  | "FORBIDDEN"
  | "VALIDATION_ERROR"
  | "CONFLICT"
  | "INTERNAL_ERROR"
  | "RATE_LIMITED";

export interface AppError {
  code: ErrorCode;
  message: string;
  details?: unknown;
}

/**
 * API 표준 응답 형식 (공통).
 *
 * 단일 소스: design/api-spec.md (# 개정 §1 v2 이후).
 * conventions.md §5-1과 일치. 프론트(api/client.ts)·백(middleware/error.ts)·테스트
 * 모두 `ok` 필드로 분기한다.
 */
export interface ApiSuccessResponse<T> {
  ok: true;
  data: T;
}

export interface ApiErrorResponse {
  ok: false;
  error: {
    code: ErrorCode;
    message: string;
  };
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;
