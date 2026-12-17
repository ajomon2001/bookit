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

  const service = db.prepare("SELECT id FROM services WHERE id = ?").get(serviceId);
  if (!service) {
    res.status(404).json({ error: "Service not found" });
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