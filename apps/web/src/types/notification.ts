// types/notification.ts — frontend-only notification types
export interface ChangeNotification {
  id: string;
  message: string;
  linkTo?: string;
  linkLabel?: string;
}
