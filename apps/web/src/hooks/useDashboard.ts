import { useQuery } from "@tanstack/react-query";
import { dashboardService } from "@/services/dashboard.service";

export const dashboardKey = ["dashboard"] as const;

export function useDashboard() {
  return useQuery({
    queryKey: dashboardKey,
    queryFn: dashboardService.get,
    // Tasks change on other pages, so always show fresh numbers when you come back
    refetchOnMount: "always",
  });
}