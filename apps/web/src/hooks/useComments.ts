import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getApiErrorMessage } from "@/lib/api";
import { commentService } from "@/services/comment.service";

export const commentsKey = (taskId: string) => ["comments", taskId] as const;

export function useComments(taskId: string) {
  return useQuery({
    queryKey: commentsKey(taskId),
    queryFn: () => commentService.list(taskId),
    enabled: !!taskId,
  });
}

export function useCreateComment(taskId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (content: string) => commentService.create(taskId, content),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: commentsKey(taskId) }),
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });
}

export function useUpdateComment(taskId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ commentId, content }: { commentId: string; content: string }) =>
      commentService.update(commentId, content),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: commentsKey(taskId) }),
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });
}

export function useDeleteComment(taskId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (commentId: string) => commentService.remove(commentId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: commentsKey(taskId) }),
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });
}