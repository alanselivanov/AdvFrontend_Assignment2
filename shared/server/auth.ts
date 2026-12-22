import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

import type { User } from "../domain/types";

export function createAuth(sessionCookie = "flowlens_perf_session") {
  const accounts = [
    {
      id: "u-admin",

      username: "admin",

      name: "Alan Selivanov",

      role: "admin",

      password: "Admin123!",
    },

    {
      id: "u-analyst",

      username: "analyst",

      name: "Research Analyst",

      role: "analyst",

      password: "Analyst123!",
    },

    {
      id: "u-viewer",

      username: "viewer",

      name: "Research Observer",

      role: "viewer",

      password: "Viewer123!",
    },
  ].map(({ password, ...user }) => {
    const salt = randomBytes(16);

    return {
      ...user,

      role: user.role as User["role"],

      salt,

      hash: scryptSync(password, salt, 64),
    };
  });

  const sessions = new Map<string, { id: string; expires: number }>();

  const publicUser = (a: (typeof accounts)[number]): User => ({
    id: a.id,

    username: a.username,

    name: a.name,

    role: a.role,
  });

  const sessionId = (cookie = "") =>
    cookie

      .split(";")

      .map((s) => s.trim())

      .find((s) => s.startsWith(`${sessionCookie}=`))

      ?.slice(sessionCookie.length + 1);

  return {
    login(username: string, password: string) {
      const a = accounts.find((a) => a.username === username);

      if (!a || !timingSafeEqual(scryptSync(password, a.salt, 64), a.hash))
        return null;

      const token = randomBytes(32).toString("hex");

      sessions.set(token, { id: a.id, expires: Date.now() + 28800000 });

      return { token, user: publicUser(a) };
    },

    current(cookie?: string) {
      const token = sessionId(cookie);

      const s = token ? sessions.get(token) : undefined;

      if (!s) return null;

      if (s.expires < Date.now()) {
        sessions.delete(token!);

        return null;
      }

      const a = accounts.find((a) => a.id === s.id);

      return a ? publicUser(a) : null;
    },

    logout(cookie?: string) {
      const token = sessionId(cookie);

      if (token) sessions.delete(token);
    },

    list: () => accounts.map(publicUser),

    setRole(id: string, role: User["role"]) {
      const a = accounts.find((a) => a.id === id);

      if (!a) return null;

      a.role = role;

      return publicUser(a);
    },
  };
}
