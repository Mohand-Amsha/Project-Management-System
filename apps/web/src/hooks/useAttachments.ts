import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getApiErrorMessage } from "@/lib/api";
import { attachmentService } from "@/services/attachment.service";
import type { Attachment } from "@/types/attachment";

export const attachmentsKey = (taskId: string) => ["attachments", taskId] as const;

export function useAttachments(taskId: string) {
  return useQuery({
    queryKey: attachmentsKey(taskId),
    queryFn: () => attachmentService.list(taskId),
    enabled: !!taskId,
  });
}

export function useUploadAttachment(taskId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => attachmentService.upload(taskId, file),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: attachmentsKey(taskId) }),
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });
}

export function useDownloadAttachment() {
  return useMutation({
    mutationFn: (attachment: Attachment) => attachmentService.download(attachment),
    onError: () => toast.error("Could not download the file"),
  });
}

export function useDeleteAttachment(taskId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => attachmentService.remove(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: attachmentsKey(taskId) }),
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });
}