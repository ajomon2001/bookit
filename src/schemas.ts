import { z } from "zod";

export const createServiceSchema = z.object({
  name: z.string().min(1, "name cannot be empty"),
  durationMinutes: z.number().int().positive(),
  price: z.number().min(0),
});

export const updateServiceSchema = createServiceSchema.partial();