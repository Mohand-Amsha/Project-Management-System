import { api, ApiResponse } from "@/lib/api";
import type { DashboardData } from "@/types/dashboard";

export const dashboardService = {
  get: async (): Promise<DashboardData> => {
    const { data } = await api.get<ApiResponse<DashboardData>>("/api/dashboard");
    return data.data;
  },
};