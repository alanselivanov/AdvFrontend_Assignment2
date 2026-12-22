import { afterAll, beforeAll, expect, it } from "vitest";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { createApiMiddleware } from "../shared/server/mockApi";

const middleware = createApiMiddleware(0);
const server = createServer((req, res) => {
  middleware(req, res, () => {
    res.statusCode = 404;
    res.end();
  }).catch((e) => {
    res.statusCode = 500;
    res.end(String(e));
  });
});
let base = "";
beforeAll(async () => {
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve());
  });
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(async () => {
  await new Promise<void>((resolve, reject) =>
    server.close((e) => (e ? reject(e) : resolve())),
  );
});
async function request(
  path: string,
  method = "GET",
  body?: unknown,
  cookie = "",
) {
  return fetch(base + path, {
    method,
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}
async function signIn(username: string, password: string) {
  const response = await request("/api/login", "POST", { username, password });
  expect(response.status).toBe(200);
  const data = await response.json();
  expect(data).not.toHaveProperty("password");
  expect(data).not.toHaveProperty("hash");
  return response.headers.get("set-cookie")!.split(";")[0];
}
it("enforces authentication, role boundaries, immediate role changes and logout over HTTP", async () => {
  expect((await request("/api/snapshot")).status).toBe(401);
  expect(
    (
      await request("/api/login", "POST", {
        username: "admin",
        password: "wrong",
      })
    ).status,
  ).toBe(401);
  const viewer = await signIn("viewer", "Viewer123!");
  expect(
    (await request("/api/snapshot", "GET", undefined, viewer)).status,
  ).toBe(200);
  expect(
    (
      await request(
        "/api/alerts/FL-10001",
        "PATCH",
        { status: "Resolved", role: "admin" },
        viewer,
      )
    ).status,
  ).toBe(403);
  expect((await request("/api/users", "GET", undefined, viewer)).status).toBe(
    403,
  );
  const analyst = await signIn("analyst", "Analyst123!");
  expect(
    (
      await request(
        "/api/alerts/FL-10001",
        "PATCH",
        { status: "Resolved" },
        analyst,
      )
    ).status,
  ).toBe(200);
  expect(
    (
      await request(
        "/api/users/u-viewer/role",
        "PATCH",
        { role: "admin" },
        analyst,
      )
    ).status,
  ).toBe(403);
  const admin = await signIn("admin", "Admin123!");
  const users = await request("/api/users", "GET", undefined, admin);
  expect(await users.json()).toHaveLength(3);
  expect(
    (
      await request(
        "/api/users/u-admin/role",
        "PATCH",
        { role: "viewer" },
        admin,
      )
    ).status,
  ).toBe(400);
  expect(
    (
      await request(
        "/api/users/u-viewer/role",
        "PATCH",
        { role: "invalid" },
        admin,
      )
    ).status,
  ).toBe(400);
  expect(
    (
      await request(
        "/api/users/u-viewer/role",
        "PATCH",
        { role: "analyst" },
        admin,
      )
    ).status,
  ).toBe(200);
  expect(
    (await request("/api/alerts/FL-10001", "PATCH", { status: "New" }, viewer))
      .status,
  ).toBe(200);
  expect(
    (
      await request(
        "/api/users/u-viewer/role",
        "PATCH",
        { role: "viewer" },
        admin,
      )
    ).status,
  ).toBe(200);
  expect(
    (
      await request(
        "/api/alerts/FL-10001",
        "PATCH",
        { status: "Resolved" },
        viewer,
      )
    ).status,
  ).toBe(403);
  expect(
    (await request("/api/snapshot?fail=1", "GET", undefined, admin)).status,
  ).toBe(503);
  await request("/api/logout", "POST", undefined, viewer);
  expect((await request("/api/me", "GET", undefined, viewer)).status).toBe(401);
});
