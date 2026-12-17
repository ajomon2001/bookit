import { Router } from "express";
import type { Service } from "../types";
import { createServiceSchema, updateServiceSchema } from "../schemas";

const router = Router();

const services: Service[] = [
  { id: 1, name: "Haircut", durationMinutes: 30, price: 20 },
];
let nextId = 2;

router.get("/", (req, res) => {
  res.json(services);
});

router.post("/", (req, res) => {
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
  const service: Service = { id: nextId++, name, durationMinutes, price };
  services.push(service);
  res.status(201).json(service);
});

router.get("/:id", (req, res) => {
  const id = Number(req.params.id);
  const service = services.find((s) => s.id === id);

  if (!service) {
    res.status(404).json({ error: "Service not found" });
    return;
  }

  res.json(service);
});

router.put("/:id", (req, res) => {
  const id = Number(req.params.id);
  const service = services.find((s) => s.id === id);

  if (!service) {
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

  Object.assign(service, result.data);
  res.json(service);
});

router.delete("/:id", (req, res) => {
  const id = Number(req.params.id);
  const index = services.findIndex((s) => s.id === id);

  if (index === -1) {
    res.status(404).json({ error: "Service not found" });
    return;
  }

  services.splice(index, 1);
  res.status(204).send();
});

export default router;