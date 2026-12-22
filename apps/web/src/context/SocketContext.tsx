"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { io } from "socket.io-client";
import { toast } from "sonner";

import { useAuth } from "@/context/AuthContext";
import { commentsKey } from "@/hooks/useComments";
import { myTasksKey } from "@/hooks/useMyTasks";
import { notificationsKey } from "@/hooks/useNotifications";
import { tasksKey } from "@/hooks/useTasks";
import { tokenStorage } from "@/lib/auth";
import { refreshSession } from "@/lib/api";
import type { AppNotification } from "@/types/notification";

const SOCKET_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5050";

/**
 * Keeps a live connection to the server while you are signed in.
 * When the server pushes a notification we show a toast and refresh whatever
 * is affected (the bell, the task's comments, the task lists), so the screen
 * updates without a page reload.
 */
export function SocketProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?._id;

  useEffect(() => {
    if (!userId) return;

    // The token is read again on every (re)connect, so a fresh login is picked up
    const socket = io(SOCKET_URL, {
      auth: (cb) => cb({ token: tokenStorage.getAccess() }),
    });

        // The server rejects an expired token while connecting. Get a new one and try again, once.
    let retried = false;
    socket.on("connect", () => {
      retried = false;
    });
    socket.on("connect_error", async (err) => {
      if (err.message !== "unauthorized" || retried) return;
      retried = true;
      const token = await refreshSession().catch(() => null);
      if (token) socket.connect();
    });


    socket.on("notification:new", (n: AppNotification) => {
      queryClient.invalidateQueries({ queryKey: notificationsKey });
      queryClient.invalidateQueries({ queryKey: myTasksKey });
      if (n.task) queryClient.invalidateQueries({ queryKey: commentsKey(n.task._id) });
      if (n.project) queryClient.invalidateQueries({ queryKey: tasksKey(n.project._id) });
      toast(n.message);
    });

    return () => {
      socket.close();
    };
  }, [userId, queryClient]);

  return <>{children}</>;
}