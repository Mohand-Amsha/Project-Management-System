import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { getApiErrorMessage } from "@/lib/api";
import { decisionService } from "@/services/decision.service";
import type { CreateDecisionPayload } from "@/types/decision";

export const decisionsKey = (projectId: string) => ["decisions", projectId] as const;

export function useDecisions(projectId: string) {
  return useQuery({
    queryKey: decisionsKey(projectId),
    queryFn: () => decisionService.list(projectId),
    enabled: !!projectId,
  });
}

export function useCreateDecision(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateDecisionPayload) => decisionService.create(projectId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: decisionsKey(projectId) });
      toast.success("Decision logged");
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });
}

export function useDeleteDecision(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => decisionService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: decisionsKey(projectId) });
      toast.success("Decision deleted");
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });
}