import type { Plugin } from "vite";

import type { IncomingMessage, ServerResponse } from "node:http";

import fs from "node:fs";

import path from "node:path";

import { createAuth } from "./auth";

import { canInvestigate, canManageUsers } from "../domain/permissions";

import type { Alert, Experiment, Role } from "../domain/types";

export function createApiMiddleware(
  delay = 50,
  sessionCookie = "flowlens_perf_session",
) {
  const alerts: Alert[] = JSON.parse(
    fs.readFileSync(path.resolve("data/alerts.json"), "utf8"),
  );

  const experiments: Experiment[] = JSON.parse(
    fs.readFileSync(path.resolve("data/experiments.json"), "utf8"),
  );

  const auth = createAuth(sessionCookie);

  const cookie = (token: string) =>
    `${sessionCookie}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${token ? 28800 : 0}`;

  return async (
    req: IncomingMessage,

    res: ServerResponse,

    next: () => void,
  ) => {
    if (!req.url?.startsWith("/api/")) return next();

    res.setHeader("Content-Type", "application/json");

    res.setHeader("Cache-Control", "no-store");

    const send = (code: number, data: unknown) => {
      res.statusCode = code;

      res.end(JSON.stringify(data));
    };

    if (
      req.method !== "GET" &&
      req.headers.origin &&
      ![`http://${req.headers.host}`, `https://${req.headers.host}`].includes(
        req.headers.origin,
      )
    )
      return send(403, { error: "Origin not allowed" });

    let body: Record<string, unknown> = {};

    if (req.method === "POST" || req.method === "PATCH") {
      try {
        let raw = "";

        for await (const chunk of req) {
          raw += chunk;

          if (raw.length > 4096)
            return send(413, { error: "Request too large" });
        }

        body = raw ? JSON.parse(raw) : {};

        if (!body || typeof body !== "object" || Array.isArray(body))
          return send(400, { error: "Invalid JSON object" });
      } catch {
        return send(400, { error: "Invalid JSON" });
      }
    }

    await new Promise((r) => setTimeout(r, delay));

    const url = new URL(req.url, "http://localhost");

    if (url.pathname === "/api/login" && req.method === "POST") {
      if (
        typeof body.username !== "string" ||
        typeof body.password !== "string"
      )
        return send(400, { error: "Username and password required" });

      const s = auth.login(body.username, body.password);

      if (!s) return send(401, { error: "Invalid username or password" });

      auth.logout(req.headers.cookie);

      res.setHeader("Set-Cookie", cookie(s.token));

      return send(200, s.user);
    }

    if (url.pathname === "/api/logout" && req.method === "POST") {
      auth.logout(req.headers.cookie);

      res.setHeader("Set-Cookie", cookie(""));

      return send(200, { ok: true });
    }

    const user = auth.current(req.headers.cookie);

    if (!user) return send(401, { error: "Please sign in" });

    if (url.pathname === "/api/me" && req.method === "GET")
      return send(200, user);

    if (url.pathname === "/api/users" && req.method === "GET") {
      if (!canManageUsers(user.role))
        return send(403, { error: "Administrator access required" });

      return send(200, auth.list());
    }

    const role = url.pathname.match(/^\/api\/users\/([\w-]+)\/role$/);

    if (role && req.method === "PATCH") {
      if (!canManageUsers(user.role))
        return send(403, { error: "Administrator access required" });

      if (role[1] === user.id)
        return send(400, { error: "Cannot change your own role" });

      if (!["admin", "analyst", "viewer"].includes(String(body.role)))
        return send(400, { error: "Invalid role" });

      const updated = auth.setRole(role[1], body.role as Role);

      return updated
        ? send(200, updated)
        : send(404, { error: "User not found" });
    }

    if (url.pathname === "/api/snapshot" && req.method === "GET") {
      if (url.searchParams.get("fail") === "1")
        return send(503, { error: "Simulated service unavailable" });

      return send(200, { alerts, experiments });
    }

    const match = url.pathname.match(/^\/api\/alerts\/([\w-]+)$/);

    if (match && req.method === "PATCH") {
      if (!canInvestigate(user.role))
        return send(403, {
          error: "Read-only access: analyst or administrator role required",
        });

      if (!["New", "Investigating", "Resolved"].includes(String(body.status)))
        return send(400, { error: "Invalid status" });

      const alert = alerts.find((a) => a.id === match[1]);

      if (!alert) return send(404, { error: "Alert not found" });

      alert.status = body.status as Alert["status"];

      return send(200, alert);
    }

    send(404, { error: "Unknown API endpoint" });
  };
}

export function mockApi(variant = "baseline"): Plugin {
  const middleware = createApiMiddleware(50, `flowlens_${variant}_session`);

  return {
    name: "flowlens-mock-rest-api",

    configureServer(s) {
      s.middlewares.use(middleware);
    },

    configurePreviewServer(s) {
      s.middlewares.use(middleware);
    },
  };
}
