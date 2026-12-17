import db from "./db";
import { hashPassword } from "./auth/password";

export function seedOwner() {
  const email = process.env.ADMIN_EMAIL?.toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) return;

  const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
  if (existing) return;

  db.prepare("INSERT INTO users (email, password_hash, role) VALUES (?, ?, 'owner')").run(
    email,
    hashPassword(password)
  );
  console.log(`Created owner account for ${email}`);
}

export function seedSampleServices() {
  if (process.env.SEED_SAMPLE_DATA !== "true") return;

  const row = db.prepare("SELECT COUNT(*) AS count FROM services").get() as unknown as {
    count: number;
  };
  if (row.count > 0) return;

  const insert = db.prepare(
    "INSERT INTO services (name, duration_minutes, price) VALUES (?, ?, ?)"
  );
  insert.run("Haircut", 30, 20);
  insert.run("Beard trim", 15, 10);
  console.log("Added sample services");
}