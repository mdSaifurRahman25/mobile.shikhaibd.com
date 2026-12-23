import type { UserRole } from "./common.types";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  academyName?: string;
  academySlug?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  role?: "student" | "instructor";
}
