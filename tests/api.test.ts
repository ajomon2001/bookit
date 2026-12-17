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
  const res = await fetch(baseUrl + "/api" + path, {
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
function futureTime(daysAhead: number, hour: number, minute = 0) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + daysAhead);
  d.setUTCHours(hour, minute, 0, 0);
  return d.toISOString();
}

async function createService(durationMinutes = 30) {
  const ownerToken = await registerAndLogin("owner@example.com", true);
  const res = await api("/services", {
    method: "POST",
    token: ownerToken,
    body: { name: "Test service", durationMinutes, price: 10 },
  });
  return res.body.id as number;
}

async function book(token: string, serviceId: number, startTime: string) {
  return api("/bookings", {
    method: "POST",
    token,
    body: { serviceId, customerName: "Test", startTime },
  });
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
test("booking without a token returns 401", async () => {
  const res = await api("/bookings", {
    method: "POST",
    body: { serviceId: 1, customerName: "Test", startTime: futureTime(9, 9) },
  });
  assert.equal(res.status, 401);
});

test("a customer can book a service", async () => {
  const serviceId = await createService();
  const token = await registerAndLogin("c1@example.com");
  const res = await book(token, serviceId, futureTime(10, 9));
  assert.equal(res.status, 201);
  assert.equal(res.body.serviceId, serviceId);
});

test("an overlapping booking is rejected with 409", async () => {
  const serviceId = await createService(30);
  const token = await registerAndLogin("c2@example.com");
  const first = await book(token, serviceId, futureTime(11, 10));
  assert.equal(first.status, 201);
  const clash = await book(token, serviceId, futureTime(11, 10, 15));
  assert.equal(clash.status, 409);
});

test("a booking that starts exactly when another ends is allowed", async () => {
  const serviceId = await createService(30);
  const token = await registerAndLogin("c3@example.com");
  const first = await book(token, serviceId, futureTime(12, 10));
  const second = await book(token, serviceId, futureTime(12, 10, 30));
  assert.equal(first.status, 201);
  assert.equal(second.status, 201);
});

test("a booking in the past is rejected with 400", async () => {
  const serviceId = await createService();
  const token = await registerAndLogin("c4@example.com");
  const res = await book(token, serviceId, "2020-01-01T10:00:00Z");
  assert.equal(res.status, 400);
});

test("customers see only their own bookings, the owner sees all", async () => {
  const serviceId = await createService();
  const tokenA = await registerAndLogin("ca@example.com");
  const tokenB = await registerAndLogin("cb@example.com");
  const ownerToken = await registerAndLogin("owner@example.com", true);

  await book(tokenA, serviceId, futureTime(13, 9));
  await book(tokenB, serviceId, futureTime(13, 11));

  const listA = await api("/bookings", { token: tokenA });
  const listOwner = await api("/bookings", { token: ownerToken });

  assert.equal(listA.body.length, 1);
  assert.ok(listOwner.body.length >= 2);
});

test("a customer cannot cancel someone else's booking but can cancel their own", async () => {
  const serviceId = await createService();
  const tokenA = await registerAndLogin("cc@example.com");
  const tokenB = await registerAndLogin("cd@example.com");

  const created = await book(tokenA, serviceId, futureTime(14, 9));
  const id = created.body.id;

  const other = await api(`/bookings/${id}`, { method: "DELETE", token: tokenB });
  assert.equal(other.status, 404);

  const own = await api(`/bookings/${id}`, { method: "DELETE", token: tokenA });
  assert.equal(own.status, 204);

  const rebook = await book(tokenB, serviceId, futureTime(14, 9));
  assert.equal(rebook.status, 201);
});
test("a service that has bookings cannot be deleted (409)", async () => {
  const serviceId = await createService();
  const customer = await registerAndLogin("cust-del@example.com");
  const ownerToken = await registerAndLogin("owner@example.com", true);

  await book(customer, serviceId, futureTime(15, 9));

  const res = await api(`/services/${serviceId}`, {
    method: "DELETE",
    token: ownerToken,
  });
  assert.equal(res.status, 409);
});