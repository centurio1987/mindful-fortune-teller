// stores/notification.ts — notifications state
import { defineStore } from "pinia";
import { computed, ref } from "vue";

export interface Notification {
  id: string;
  notificationType: string;
  referenceId: string;
  isRead: boolean;
  isPersistent: boolean;
  triggeredAt: string;
}

export const useNotificationStore = defineStore("notification", () => {
  const notifications = ref<Notification[]>([]);

  const unreadCount = computed(() => notifications.value.filter((n) => !n.isRead).length);

  function setNotifications(list: Notification[]) {
    // TODO: implement
    notifications.value = list;
  }

  function markRead(id: string) {
    const n = notifications.value.find((n) => n.id === id);
    if (n) n.isRead = true;
  }

  return { notifications, unreadCount, setNotifications, markRead };
});
