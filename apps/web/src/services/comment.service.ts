import { api, ApiResponse } from "@/lib/api";
import type { Comment } from "@/types/comment";

export const commentService = {
  list: async (taskId: string): Promise<Comment[]> => {
    const { data } = await api.get<ApiResponse<Comment[]>>(`/api/tasks/${taskId}/comments`);
    return data.data;
  },

  create: async (taskId: string, content: string): Promise<Comment> => {
    const { data } = await api.post<ApiResponse<Comment>>(`/api/tasks/${taskId}/comments`, {
      content,
    });
    return data.data;
  },

  update: async (commentId: string, content: string): Promise<Comment> => {
    const { data } = await api.patch<ApiResponse<Comment>>(`/api/comments/${commentId}`, {
      content,
    });
    return data.data;
  },

  remove: async (commentId: string): Promise<void> => {
    await api.delete(`/api/comments/${commentId}`);
  },
};