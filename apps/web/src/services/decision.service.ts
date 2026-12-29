import { api, ApiResponse } from "@/lib/api";
import type { CreateDecisionPayload, Decision } from "@/types/decision";

export const decisionService = {
  list: async (projectId: string): Promise<Decision[]> => {
    const { data } = await api.get<ApiResponse<Decision[]>>(`/api/projects/${projectId}/decisions`);
    return data.data;
  },
  create: async (projectId: string, payload: CreateDecisionPayload): Promise<Decision> => {
    const { data } = await api.post<ApiResponse<Decision>>(`/api/projects/${projectId}/decisions`, payload);
    return data.data;
  },
  remove: async (id: string): Promise<void> => {
    await api.delete(`/api/decisions/${id}`);
  },
};