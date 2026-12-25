import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getApiErrorMessage } from "@/lib/api";
import { myTasksKey } from "@/hooks/useMyTasks";
import { taskKey } from "@/hooks/useTask";
import { tasksKey } from "@/hooks/useTasks";
import { taskService } from "@/services/task.service";
import type { Task, UpdateTaskPayload } from "@/types/task";

export function useRescheduleTask(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ taskId, payload }: { taskId: string; payload: UpdateTaskPayload }) =>
      taskService.update(taskId, payload),

    onMutate: async ({ taskId, payload }) => {
      await queryClient.cancelQueries({ queryKey: tasksKey(projectId) });
      const previous = queryClient.getQueryData<Task[]>(tasksKey(projectId));
      queryClient.setQueryData<Task[]>(tasksKey(projectId), (old) =>
        old?.map((t) => (t._id === taskId ? ({ ...t, ...payload } as Task) : t))
      );
      return { previous };
    },

    onError: (err, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(tasksKey(projectId), context.previous);
      toast.error(getApiErrorMessage(err));
    },

    onSettled: (_data, _err, { taskId }) => {
      queryClient.invalidateQueries({ queryKey: tasksKey(projectId) });
      queryClient.invalidateQueries({ queryKey: taskKey(taskId) });
      queryClient.invalidateQueries({ queryKey: myTasksKey });
    },
  });
}