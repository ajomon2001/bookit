import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import type { DatabaseSync } from "node:sqlite";

process.env.DB_PATH = ":memory:";
process.env.JWT_SECRET = "test-secret";

let server: Server;
let baseUrl: string;
let db: DatabaseSync;

before(async () => {
  const { app } = await import("../src/app");
  db = (await import("../src/db")).default;
  server = app.listen(0);
  const { port } = server.address() as AddressInfo;
  baseUrl = `http://localhost:${port}`;
});

after(() => {
  server.closeAllConnections();
  server.close();
});

async function api(
  path: string,
  options: { method?: string; token?: string; body?: unknown } = {}
) {
  const res = await fetch(baseUrl + path, {
    method: options.method ?? "GET",
    headers: {
      "Content-Type": "application/json",
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}

async function registerAndLogin(email: string, makeOwner = false) {
  await api("/auth/register", {
    method: "POST",
    body: { email, password: "secret1234" },
  });
  if (makeOwner) {
    db.prepare("UPDATE users SET role = 'owner' WHERE email = ?").run(email);
  }
  const res = await api("/auth/login", {
    method: "POST",
    body: { email, password: "secret1234" },
  });
  return res.body.token as string;
}

test("GET /health returns ok", async () => {
  const res = await api("/health");
  assert.equal(res.status, 200);
  assert.equal(res.body.status, "ok");
});

test("GET /services is public and starts empty", async () => {
  const res = await api("/services");
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, []);
});

test("register then login returns a token", async () => {
  const token = await registerAndLogin("a@example.com");
  assert.ok(token.length > 20);
});

test("registering the same email twice returns 409", async () => {
  await api("/auth/register", {
    method: "POST",
    body: { email: "dup@example.com", password: "secret1234" },
  });
  const res = await api("/auth/register", {
    method: "POST",
    body: { email: "dup@example.com", password: "secret1234" },
  });
  assert.equal(res.status, 409);
});

test("login with a wrong password returns 401", async () => {
  await registerAndLogin("b@example.com");
  const res = await api("/auth/login", {
    method: "POST",
    body: { email: "b@example.com", password: "wrong-password" },
  });
  assert.equal(res.status, 401);
});

test("creating a service without a token returns 401", async () => {
  const res = await api("/services", {
    method: "POST",
    body: { name: "Haircut", durationMinutes: 30, price: 20 },
  });
  assert.equal(res.status, 401);
});

test("a customer cannot create a service (403)", async () => {
  const token = await registerAndLogin("customer@example.com");
  const res = await api("/services", {
    method: "POST",
    token,
    body: { name: "Haircut", durationMinutes: 30, price: 20 },
  });
  assert.equal(res.status, 403);
});

test("an owner can create a service (201)", async () => {
  const token = await registerAndLogin("owner@example.com", true);
  const res = await api("/services", {
    method: "POST",
    token,
    body: { name: "Haircut", durationMinutes: 30, price: 20 },
  });
  assert.equal(res.status, 201);
  assert.equal(res.body.name, "Haircut");
});