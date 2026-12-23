export type UserRole =
  | "student"
  | "instructor"
  | "moderator"
  | "support"
  | "admin";

export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
}
