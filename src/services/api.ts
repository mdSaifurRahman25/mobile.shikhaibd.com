import * as SecureStore from "expo-secure-store";
import type { ApiResponse } from "../types/common.types";

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL || "https://api.shikhaibd.com/api/v1";

const TOKEN_STORAGE_KEY = "shikhai_owner_auth_token";

export const saveAuthToken = async (token: string): Promise<void> => {
  await SecureStore.setItemAsync(TOKEN_STORAGE_KEY, token);
};

export const getAuthToken = async (): Promise<string | null> => {
  return SecureStore.getItemAsync(TOKEN_STORAGE_KEY);
};

export const clearAuthToken = async (): Promise<void> => {
  await SecureStore.deleteItemAsync(TOKEN_STORAGE_KEY);
};

async function request<T>(
  path: string,
  method: "GET" | "POST" | "PATCH" | "DELETE",
  body?: unknown
): Promise<{ data: ApiResponse<T> }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);

  try {
    const token = await getAuthToken();
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      signal: controller.signal,
    });

    const data = (await response.json()) as ApiResponse<T>;
    if (!response.ok || !data.success) {
      throw new Error(data.message || `Request failed (${response.status})`);
    }
    return { data };
  } finally {
    clearTimeout(timer);
  }
}

export const api = {
  get: <T = unknown>(path: string) => request<T>(path, "GET"),
  post: <T = unknown>(path: string, body?: unknown) =>
    request<T>(path, "POST", body),
  patch: <T = unknown>(path: string, body?: unknown) =>
    request<T>(path, "PATCH", body),
  delete: <T = unknown>(path: string) => request<T>(path, "DELETE"),
};
