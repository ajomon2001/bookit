import { z } from "zod";

export const createServiceSchema = z.object({
  name: z.string().min(1, "name cannot be empty"),
  durationMinutes: z.number().int().positive(),
  price: z.number().min(0),
});

export const updateServiceSchema = createServiceSchema.partial();
export const createBookingSchema = z.object({
  serviceId: z.number().int().positive(),
  customerName: z.string().min(1, "customerName cannot be empty"),
  startTime: z.iso.datetime({ offset: true }),
});
export const registerSchema = z.object({
  email: z.email(),
  password: z.string().min(8, "password must be at least 8 characters"),
});
export const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(1, "password is required"),
});