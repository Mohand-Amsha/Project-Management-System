"use client";

import { useState } from "react";
import { Loader2, Pencil, Trash2 } from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { useComments, useDeleteComment, useUpdateComment } from "@/hooks/useComments";
import { getInitials, timeAgo } from "@/lib/format";
import type { Comment } from "@/types/comment";

function CommentItem({
  comment,
  taskId,
  canEdit,
  canDelete,
}: {
  comment: Comment;
  taskId: string;
  canEdit: boolean;
  canDelete: boolean;
}) {
  const update = useUpdateComment(taskId);
  const remove = useDeleteComment(taskId);

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(comment.content);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const startEdit = () => {
    setDraft(comment.content);
    setEditing(true);
  };

  const save = () => {
    const content = draft.trim();
    if (!content) return;
    if (content === comment.content) {
      setEditing(false);
      return;
    }
    update.mutate({ commentId: comment._id, content }, { onSuccess: () => setEditing(false) });
  };

  return (
    <div className="flex gap-3">
      <div
        title={comment.author.name}
        className="h-8 w-8 shrink-0 rounded-full bg-primary/10 flex items-center justify-center text-xs font-semibold text-primary"
      >
        {getInitials(comment.author.name)}
      </div>

      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="text-sm font-medium text-foreground">{comment.author.name}</span>
          <span>{timeAgo(comment.createdAt)}</span>
          {comment.editedAt && <span>(edited)</span>}
        </div>

        {editing ? (
          <div className="space-y-2">
            <Textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={3}
              maxLength={2000}
              aria-label="Edit comment"
              autoFocus
            />
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setEditing(false)}
                disabled={update.isPending}
              >
                Cancel
              </Button>
              <Button size="sm" onClick={save} disabled={!draft.trim() || update.isPending}>
                {update.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save
              </Button>
            </div>
          </div>
        ) : (
          <p className="whitespace-pre-wrap break-words text-sm">{comment.content}</p>
        )}

        {!editing && (canEdit || canDelete) && (
          <div className="flex gap-1 pt-0.5">
            {canEdit && (
              <Button variant="ghost" size="xs" onClick={startEdit}>
                <Pencil /> Edit
              </Button>
            )}
            {canDelete && (
              <Button variant="ghost" size="xs" onClick={() => setConfirmOpen(true)}>
                <Trash2 /> Delete
              </Button>
            )}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete this comment?"
        description="This cannot be undone."
        confirmLabel="Delete"
        isPending={remove.isPending}
        onConfirm={() =>
          remove.mutate(comment._id, { onSuccess: () => setConfirmOpen(false) })
        }
      />
    </div>
  );
}

export function CommentList({ taskId }: { taskId: string }) {
  const { user } = useAuth();
  const { data: comments, isLoading, isError } = useComments(taskId);

  if (isLoading) return <LoadingSpinner className="py-6" />;
  if (isError || !comments) {
    return <p className="text-sm text-destructive">Failed to load comments.</p>;
  }
  if (comments.length === 0) {
    return <p className="text-sm text-muted-foreground">No comments yet. Start the conversation.</p>;
  }

  return (
    <div className="space-y-5">
      {comments.map((comment) => {
        const isAuthor = comment.author._id === user?._id;
        return (
          <CommentItem
            key={comment._id}
            comment={comment}
            taskId={taskId}
            canEdit={isAuthor}
            canDelete={isAuthor || user?.role === "admin"}
          />
        );
      })}
    </div>
  );
}