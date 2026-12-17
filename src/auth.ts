import { Router } from "express";
import jwt from "jsonwebtoken";
import { registerSchema, loginSchema } from "./schemas.js";
import { hashPassword, verifyPassword } from "./auth/password.js";
import { JWT_SECRET } from "./config.js";
import db from "./db.js";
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
router.post("/login", (req, res) => {
  const result = loginSchema.safeParse(req.body);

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

  const user = db
    .prepare("SELECT id, email, password_hash AS passwordHash, role FROM users WHERE email = ?")
    .get(email) as unknown as
    | { id: number; email: string; passwordHash: string; role: string }
    | undefined;

  if (!user || !verifyPassword(result.data.password, user.passwordHash)) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }

  const token = jwt.sign({ sub: String(user.id), role: user.role }, JWT_SECRET, {
    expiresIn: "1h",
  });

  res.json({ token });
});
export default router;