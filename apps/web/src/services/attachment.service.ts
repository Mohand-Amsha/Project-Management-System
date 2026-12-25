import { api, ApiResponse } from "@/lib/api";
import type { Attachment } from "@/types/attachment";

export const attachmentService = {
  list: async (taskId: string): Promise<Attachment[]> => {
    const { data } = await api.get<ApiResponse<Attachment[]>>(`/api/tasks/${taskId}/attachments`);
    return data.data;
  },

  upload: async (taskId: string, file: File): Promise<Attachment> => {
    const form = new FormData();
    form.append("file", file); // the backend expects the field to be called "file"
    const { data } = await api.post<ApiResponse<Attachment>>(
      `/api/tasks/${taskId}/attachments`,
      form,
      { headers: { "Content-Type": "multipart/form-data" } }
    );
    return data.data;
  },

  /**
   * Downloads need the login token, so a plain <a href> would not work.
   * We fetch the file through axios and hand the browser a temporary link to save it.
   */
  download: async (attachment: Attachment): Promise<void> => {
    const { data } = await api.get<Blob>(`/api/attachments/${attachment._id}/download`, {
      responseType: "blob",
    });
    const url = URL.createObjectURL(data);
    const link = document.createElement("a");
    link.href = url;
    link.download = attachment.originalName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  },

  remove: async (id: string): Promise<void> => {
    await api.delete(`/api/attachments/${id}`);
  },
};