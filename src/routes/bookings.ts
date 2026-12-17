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

export default router;