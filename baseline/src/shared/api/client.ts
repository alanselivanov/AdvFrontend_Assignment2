import type { Snapshot, Status, Alert, User, Role } from "../../domain/types";

export class ApiError extends Error {
  constructor(
    public status: number,

    message: string,
  ) {
    super(message);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api/${path}`, init);

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));

    throw new ApiError(
      response.status,

      body.error || `Request failed (${response.status}). Please retry.`,
    );
  }

  return response.json() as Promise<T>;
}

export const api = {
  me: () => request<User>("me"),

  login: (username: string, password: string) =>
    request<User>("login", {
      method: "POST",

      headers: { "Content-Type": "application/json" },

      body: JSON.stringify({ username, password }),
    }),

  logout: () => request<{ ok: boolean }>("logout", { method: "POST" }),

  users: () => request<User[]>("users"),

  setRole: (id: string, role: Role) =>
    request<User>(`users/${id}/role`, {
      method: "PATCH",

      headers: { "Content-Type": "application/json" },

      body: JSON.stringify({ role }),
    }),

  snapshot: (signal: AbortSignal, fail = false) =>
    request<Snapshot>(`snapshot${fail ? "?fail=1" : ""}`, { signal }),

  updateStatus: (id: string, status: Status) =>
    request<Alert>(`alerts/${id}`, {
      method: "PATCH",

      headers: { "Content-Type": "application/json" },

      body: JSON.stringify({ status }),
    }),
};
