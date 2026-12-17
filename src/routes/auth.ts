import { Router } from "express";
import { registerSchema } from "../schemas";
import { hashPassword } from "../auth/password";
import db from "../db";

const router = Router();

router.post("/register", (req, res) => {
  const result = registerSchema.safeParse(req.body);

  if (!result.success) {
    res.status(400).json({
      errors: result.error.issues.map((i) => ({
        field: i.path.join("."),
        message: i.message,
      })),
    });
    return;
  }

  const email = result.data.email.toLowerCase();

  const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
  if (existing) {
    res.status(409).json({ error: "Email already registered" });
    return;
  }

  const info = db
    .prepare("INSERT INTO users (email, password_hash) VALUES (?, ?)")
    .run(email, hashPassword(result.data.password));

  res.status(201).json({ id: Number(info.lastInsertRowid), email, role: "customer" });
});

export default router;