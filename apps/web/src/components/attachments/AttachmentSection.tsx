"use client";

import { useRef, useState } from "react";
import { Download, File as FileIcon, FileImage, FileText, Loader2, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { useAuth } from "@/context/AuthContext";
import {
  useAttachments,
  useDeleteAttachment,
  useDownloadAttachment,
  useUploadAttachment,
} from "@/hooks/useAttachments";
import { formatFileSize, timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Attachment } from "@/types/attachment";

const MAX_SIZE = 10 * 1024 * 1024; // must match the backend limit

function FileTypeIcon({ mimeType }: { mimeType: string }) {
  const cls = "h-5 w-5 text-muted-foreground";
  if (mimeType.startsWith("image/")) return <FileImage className={cls} />;
  if (mimeType === "application/pdf" || mimeType.startsWith("text/")) return <FileText className={cls} />;
  return <FileIcon className={cls} />;
}

export function AttachmentSection({ taskId }: { taskId: string }) {
  const { user } = useAuth();
  const { data: files = [], isLoading } = useAttachments(taskId);
  const upload = useUploadAttachment(taskId);
  const download = useDownloadAttachment();
  const remove = useDeleteAttachment(taskId);

  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [toDelete, setToDelete] = useState<Attachment | null>(null);

  const send = (file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX_SIZE) {
      toast.error("File is too large (max 10 MB)");
      return;
    }
    upload.mutate(file);
  };

  const canDelete = (f: Attachment) => user?.role === "admin" || f.uploadedBy._id === user?._id;

  return (
    <section className="space-y-4">
      <h2 className="text-lg font-semibold">Attachments</h2>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          send(e.dataTransfer.files[0]);
        }}
        className={cn(
          "flex flex-col items-center gap-2 rounded-lg border border-dashed px-4 py-6 text-center transition-colors",
          dragging ? "border-primary bg-primary/5" : "border-border"
        )}
      >
        <input
          ref={inputRef}
          type="file"
          className="hidden"
          onChange={(e) => {
            send(e.target.files?.[0]);
            e.target.value = ""; // so choosing the same file again still triggers
          }}
        />
        <Button variant="outline" size="sm" disabled={upload.isPending} onClick={() => inputRef.current?.click()}>
          {upload.isPending ? <Loader2 className="animate-spin" /> : <Upload />}
          {upload.isPending ? "Uploading..." : "Upload a file"}
        </Button>
        <p className="text-xs text-muted-foreground">
          or drop it here. Images, PDF, Office files, text, zip. Up to 10 MB.
        </p>
      </div>

      {isLoading ? (
        <LoadingSpinner />
      ) : files.length === 0 ? (
        <p className="text-sm text-muted-foreground">No files yet.</p>
      ) : (
        <ul className="divide-y rounded-lg border">
          {files.map((f) => (
            <li key={f._id} className="flex items-center gap-3 px-4 py-3">
              <FileTypeIcon mimeType={f.mimeType} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{f.originalName}</p>
                <p className="text-xs text-muted-foreground">
                  {formatFileSize(f.size)} · {f.uploadedBy.name} · {timeAgo(f.createdAt)}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Download ${f.originalName}`}
                disabled={download.isPending && download.variables?._id === f._id}
                onClick={() => download.mutate(f)}
              >
                <Download className="h-4 w-4" />
              </Button>
              {canDelete(f) && (
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Delete ${f.originalName}`}
                  onClick={() => setToDelete(f)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(open) => !open && setToDelete(null)}
        title="Delete this file?"
        description={`"${toDelete?.originalName ?? ""}" will be removed for everyone. This cannot be undone.`}
        confirmLabel="Delete"
        isPending={remove.isPending}
        onConfirm={() => toDelete && remove.mutate(toDelete._id, { onSuccess: () => setToDelete(null) })}
      />
    </section>
  );
}