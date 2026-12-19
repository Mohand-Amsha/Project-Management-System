"use client";

import { useState } from "react";
import { Loader2, Send } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useCreateComment } from "@/hooks/useComments";

export function CommentInput({ taskId }: { taskId: string }) {
  const [content, setContent] = useState("");
  const create = useCreateComment(taskId);

  const canSend = content.trim().length > 0 && !create.isPending;

  const send = () => {
    if (!canSend) return;
    create.mutate(content.trim(), { onSuccess: () => setContent("") });
  };

  return (
    <div className="space-y-2">
      <Textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        onKeyDown={(e) => {
          // Cmd/Ctrl + Enter sends
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            send();
          }
        }}
        placeholder="Write a comment…"
        rows={3}
        maxLength={2000}
        aria-label="New comment"
      />
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground">Cmd/Ctrl + Enter to send</span>
        <Button size="sm" onClick={send} disabled={!canSend}>
          {create.isPending ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Send className="mr-2 h-4 w-4" />
          )}
          Comment
        </Button>
      </div>
    </div>
  );
}