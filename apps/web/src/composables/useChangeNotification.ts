// composables/useChangeNotification.ts — global change notification (scroll/mirror)
// design-concept §3.3: change is environmental, surface via toast not badges
import { computed, ref } from "vue";
import * as notificationApi from "../api/notification.api";
import { useAuthStore } from "../stores/auth";
import { useNotificationStore } from "../stores/notification";
import type { ChangeNotification } from "../types/notification";

export function useChangeNotification() {
  const notificationStore = useNotificationStore();
  const authStore = useAuthStore();

  const pendingToast = ref<ChangeNotification | null>(null);
  const unreadCount = computed(() => notificationStore.unreadCount);
  const hasNew = computed(() => unreadCount.value > 0);

  async function loadNotifications(): Promise<void> {
    if (!authStore.accessToken) return;
    try {
      const { notifications } = await notificationApi.getNotifications(authStore.accessToken);
      notificationStore.setNotifications(
        notifications as Parameters<typeof notificationStore.setNotifications>[0]
      );
      // Surface the first unread persistent notification as a toast
      const first = notifications.find(
        (n) => !(n as { isRead: boolean }).isRead && (n as { isPersistent: boolean }).isPersistent
      ) as { id: string; notificationType: string; referenceId: string } | undefined;
      if (first) {
        pendingToast.value = {
          id: first.id,
          message: buildMessage(first.notificationType),
          linkTo: buildLink(first.notificationType, first.referenceId),
          linkLabel: "보러 가기",
        };
      }
    } catch {
      // Non-blocking — notifications are supplementary
    }
  }

  async function dismissToast(): Promise<void> {
    const toast = pendingToast.value;
    if (!toast || !authStore.accessToken) {
      pendingToast.value = null;
      return;
    }
    try {
      await notificationApi.markNotificationRead(authStore.accessToken, toast.id);
      notificationStore.markRead(toast.id);
    } catch {
      // Best-effort
    } finally {
      pendingToast.value = null;
    }
  }

  function buildMessage(type: string): string {
    if (type === "scroll_new_page") return "운명의 서에 새로운 페이지가 열렸어요";
    if (type === "mirror_change") return "거울에 새로운 단서가 드러났어요";
    return "새로운 소식이 있어요";
  }

  function buildLink(type: string, refId: string): string {
    if (type === "scroll_new_page") return `/scroll/${refId}`;
    if (type === "mirror_change") return "/mirror";
    return "/";
  }

  return {
    pendingToast,
    hasNew,
    unreadCount,
    loadNotifications,
    dismissToast,
  };
}
