import { api, ApiResponse } from "@/lib/api";
import type { Project } from "@/types/project";

export const projectService = {
  list: async (): Promise<Project[]> => {
    const { data } = await api.get<ApiResponse<Project[]>>("/api/projects");
    return data.data;
  },
};