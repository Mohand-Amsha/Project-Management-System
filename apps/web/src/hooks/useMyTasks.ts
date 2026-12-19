import { useQuery } from "@tanstack/react-query";
import { taskService } from "@/services/task.service";

export const myTasksKey = ["my-tasks"] as const;

export function useMyTasks() {
  return useQuery({
    queryKey: myTasksKey,
    queryFn: taskService.mine,
    // Tasks change on other pages, so always show fresh data when you come back
    refetchOnMount: "always",
  });
}