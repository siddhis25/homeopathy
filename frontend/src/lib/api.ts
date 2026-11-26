import type { BaseRecord, CollectionName, DoctorProfile, Mutation } from "@/domain/types";

export const API_URL = (import.meta.env.VITE_API_URL ?? "http://localhost:8000").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

async function request<T>(path: string, init: RequestInit & { token?: string; timeoutMs?: number } = {}): Promise<T> {
  const { token, timeoutMs = 12_000, headers, ...rest } = init;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${API_URL}${path}`, {
      ...rest,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
    });
    const body = (await res.json().catch(() => ({}))) as { detail?: string } & T;
    if (!res.ok) throw new ApiError(typeof body.detail === "string" ? body.detail : `Request failed (${res.status})`, res.status);
    return body;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(err instanceof DOMException && err.name === "AbortError" ? "The server did not respond in time." : "Cannot reach the HomeoGuide server.", 0);
  } finally {
    window.clearTimeout(timer);
  }
}

export interface LoginResponse {
  token: string;
  doctor: DoctorProfile;
}

export interface PullResponse {
  changes: { collection: CollectionName; record: BaseRecord }[];
  cursor: string;
  hasMore: boolean;
}

export const api = {
  health: () => request<{ status: string }>("/api/health", { timeoutMs: 5000 }),
  login: (email: string, password: string) => request<LoginResponse>("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),
  push: (token: string, mutations: Mutation[]) => request<{ accepted: string[] }>("/api/sync/push", { method: "POST", token, body: JSON.stringify({ mutations }) }),
  pull: (token: string, since: string | undefined) => request<PullResponse>(`/api/sync/pull${since ? `?since=${encodeURIComponent(since)}` : ""}`, { token }),
};
