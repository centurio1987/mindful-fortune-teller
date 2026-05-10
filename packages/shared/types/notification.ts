/** 알림 유형 */
export type NotificationType =
  | "scroll_new_page"
  | "scroll_new_chapter"
  | "monthly_fortune"
  | "yearly_fortune"
  | "journal_reminder";

/** 통합 알림 엔티티 */
export interface FortuneNotification {
  id: string;
  userId: string;
  notificationType: NotificationType;
  referenceId: string | null; // 관련 리소스 ID
  isRead: boolean;
  isPersistent: boolean; // 헤더 상시 인디케이터 vs 일회성 토스트
  triggeredAt: string; // ISO8601
  readAt: string | null; // ISO8601
  expiresAt: string | null; // ISO8601
}
