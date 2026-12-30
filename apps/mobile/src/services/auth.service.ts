import { api, ApiResponse } from "@/lib/api";
import type { AuthResponse, User } from "@/types/api";

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  organizationName: string;
}

export const authService = {
  login: async (payload: { email: string; password: string }): Promise<AuthResponse> => {
    const { data } = await api.post<ApiResponse<AuthResponse>>("/api/auth/login", payload);
    return data.data;
  },

  register: async (payload: RegisterPayload): Promise<AuthResponse> => {
    const { data } = await api.post<ApiResponse<AuthResponse>>("/api/auth/register", payload);
    return data.data;
  },
  me: async (): Promise<User> => {
    const { data } = await api.get<ApiResponse<User>>("/api/auth/me");
    return data.data;
  },
};