import { Router } from "express";
import type { Service } from "../types";
import { createServiceSchema, updateServiceSchema } from "../schemas";
import db from "../db";
import { requireAuth, requireRole } from "../middleware/auth";
const router = Router();

const columns = "id, name, duration_minutes AS durationMinutes, price";

router.get("/", (req, res) => {
  const services = db
    .prepare(`SELECT ${columns} FROM services`)
    .all() as unknown as Service[];
  res.json(services);
});

router.post("/", requireAuth, requireRole("owner"), (req, res) => {
  const result = createServiceSchema.safeParse(req.body);

  if (!result.success) {
    res.status(400).json({
      errors: result.error.issues.map((i) => ({
        field: i.path.join("."),
        message: i.message,
      })),
    });
    return;
  }

  const { name, durationMinutes, price } = result.data;
  const info = db
    .prepare("INSERT INTO services (name, duration_minutes, price) VALUES (?, ?, ?)")
    .run(name, durationMinutes, price);

  const service = db
    .prepare(`SELECT ${columns} FROM services WHERE id = ?`)
    .get(info.lastInsertRowid) as unknown as Service;
  res.status(201).json(service);
});

router.get("/:id", (req, res) => {
  const id = Number(req.params.id);
  const service = db
    .prepare(`SELECT ${columns} FROM services WHERE id = ?`)
    .get(id) as unknown as Service | undefined;

  if (!service) {
    res.status(404).json({ error: "Service not found" });
    return;
  }

  res.json(service);
});

router.put("/:id", requireAuth, requireRole("owner"), (req, res) => {
  const id = Number(req.params.id);
  const existing = db
    .prepare(`SELECT ${columns} FROM services WHERE id = ?`)
    .get(id) as unknown as Service | undefined;

  if (!existing) {
    res.status(404).json({ error: "Service not found" });
    return;
  }

  const result = updateServiceSchema.safeParse(req.body);

  if (!result.success) {
    res.status(400).json({
      errors: result.error.issues.map((i) => ({
        field: i.path.join("."),
        message: i.message,
      })),
    });
    return;
  }

  const updated = { ...existing, ...result.data };
  db.prepare(
    "UPDATE services SET name = ?, duration_minutes = ?, price = ? WHERE id = ?"
  ).run(updated.name, updated.durationMinutes, updated.price, id);

  res.json(updated);
});

router.delete("/:id", requireAuth, requireRole("owner"), (req, res) => {
  const id = Number(req.params.id);
    const used = db
    .prepare("SELECT COUNT(*) AS count FROM bookings WHERE service_id = ?")
    .get(id) as unknown as { count: number };

  if (used.count > 0) {
    res.status(409).json({ error: "Service has bookings and cannot be deleted" });
    return;
  }
  const info = db.prepare("DELETE FROM services WHERE id = ?").run(id);

  if (info.changes === 0) {
    res.status(404).json({ error: "Service not found" });
    return;
  }

  res.status(204).send();
});

export default router;