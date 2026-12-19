import { api, ApiResponse } from "@/lib/api";
import type { OrganizationDetails } from "@/types/organization";

export const organizationService = {
  get: async (): Promise<OrganizationDetails> => {
    const { data } = await api.get<ApiResponse<OrganizationDetails>>("/api/organization");
    return data.data;
  },

  update: async (payload: { name: string }): Promise<OrganizationDetails> => {
    const { data } = await api.patch<ApiResponse<OrganizationDetails>>("/api/organization", payload);
    return data.data;
  },
};