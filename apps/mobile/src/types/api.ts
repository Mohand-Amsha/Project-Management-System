export type UserRole = "admin" | "pm" | "member";

export interface User {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  organization: string | { _id: string; name: string };
  avatar?: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}