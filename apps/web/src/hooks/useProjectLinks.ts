import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { projectKey } from "@/hooks/useProject";
import { getApiErrorMessage } from "@/lib/api";
import { projectService } from "@/services/project.service";

/** Both calls return the updated project, so we put it straight into the cache. */
export function useAddLink(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: { url: string; label?: string }) => projectService.addLink(projectId, payload),
    onSuccess: (project) => {
      queryClient.setQueryData(projectKey(projectId), project);
      toast.success("Link pinned");
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });
}

export function useRemoveLink(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (linkId: string) => projectService.removeLink(projectId, linkId),
    onSuccess: (project) => queryClient.setQueryData(projectKey(projectId), project),
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });
}