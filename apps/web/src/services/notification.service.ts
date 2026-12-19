import { api, ApiResponse } from "@/lib/api";
import type { AppNotification, NotificationsResponse } from "@/types/notification";

export const notificationService = {
  list: async (): Promise<NotificationsResponse> => {
    const { data } = await api.get<ApiResponse<NotificationsResponse>>("/api/notifications");
    return data.data;
  },

  markRead: async (id: string): Promise<AppNotification> => {
    const { data } = await api.patch<ApiResponse<AppNotification>>(`/api/notifications/${id}/read`);
    return data.data;
  },

  markAllRead: async (): Promise<void> => {
    await api.patch("/api/notifications/read-all");
  },
};