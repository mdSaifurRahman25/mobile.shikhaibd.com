import type { UserRole } from "./common.types";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  academyName?: string;
  academySlug?: string;
  customDomain?: string;
  subscriptionPlan?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
  /** Optional academy slug when Academy Staff (moderator/support) log in */
  academySlug?: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  role?: "instructor";
}
