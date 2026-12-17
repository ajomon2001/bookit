import { Router } from "express";
import type { Booking } from "../types";
import { createBookingSchema } from "../schemas";
import db from "../db";

const router = Router();

const selectBooking = `
  SELECT b.id,
         b.service_id AS serviceId,
         s.name AS serviceName,
         b.customer_name AS customerName,
         b.start_time AS startTime
  FROM bookings b
  JOIN services s ON s.id = b.service_id
`;

router.get("/", (req, res) => {
  const bookings = db
    .prepare(`${selectBooking} ORDER BY b.start_time`)
    .all() as unknown as Booking[];
  res.json(bookings);
});

router.post("/", (req, res) => {
  const result = createBookingSchema.safeParse(req.body);

  if (!result.success) {
    res.status(400).json({
      errors: result.error.issues.map((i) => ({
        field: i.path.join("."),
        message: i.message,
      })),
    });
    return;
  }

  const { serviceId, customerName, startTime } = result.data;
if (new Date(startTime).getTime() <= Date.now()) {
  res.status(400).json({
    errors: [{ field: "startTime", message: "startTime must be in the future" }],
  });
  return;
}
  const service = db
    .prepare("SELECT id, duration_minutes AS durationMinutes FROM services WHERE id = ?")
    .get(serviceId) as unknown as { id: number; durationMinutes: number } | undefined;

  if (!service) {
    res.status(404).json({ error: "Service not found" });
    return;
  }

  const newStart = new Date(startTime).getTime();
  const newEnd = newStart + service.durationMinutes * 60_000;

  const existing = db
    .prepare(
      `SELECT b.start_time AS startTime, s.duration_minutes AS durationMinutes
       FROM bookings b
       JOIN services s ON s.id = b.service_id`
    )
    .all() as unknown as { startTime: string; durationMinutes: number }[];

  const conflict = existing.some((b) => {
    const start = new Date(b.startTime).getTime();
    const end = start + b.durationMinutes * 60_000;
    return newStart < end && newEnd > start;
  });

  if (conflict) {
    res.status(409).json({ error: "That time slot is already booked" });
    return;
  }

  const info = db
    .prepare("INSERT INTO bookings (service_id, customer_name, start_time) VALUES (?, ?, ?)")
    .run(serviceId, customerName, startTime);

  const booking = db
    .prepare(`${selectBooking} WHERE b.id = ?`)
    .get(info.lastInsertRowid) as unknown as Booking;
  res.status(201).json(booking);
});
router.get("/:id", (req, res) => {
  const id = Number(req.params.id);
  const booking = db
    .prepare(`${selectBooking} WHERE b.id = ?`)
    .get(id) as unknown as Booking | undefined;

  if (!booking) {
    res.status(404).json({ error: "Booking not found" });
    return;
  }

  res.json(booking);
});

router.delete("/:id", (req, res) => {
  const id = Number(req.params.id);
  const info = db.prepare("DELETE FROM bookings WHERE id = ?").run(id);

  if (info.changes === 0) {
    res.status(404).json({ error: "Booking not found" });
    return;
  }

  res.status(204).send();
});
export default router;