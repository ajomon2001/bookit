import express from "express";

const app = express();
app.use(express.json());

interface Service {
  id: number;
  name: string;
  durationMinutes: number;
  price: number;
}

const services: Service[] = [
  { id: 1, name: "Haircut", durationMinutes: 30, price: 20 },
];
let nextId = 2;

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.get("/services", (req, res) => {
  res.json(services);
});

app.post("/services", (req, res) => {
  const { name, durationMinutes, price } = req.body;

  if (!name || !durationMinutes || price === undefined) {
    res.status(400).json({ error: "name, durationMinutes and price are required" });
    return;
  }

  const service: Service = { id: nextId++, name, durationMinutes, price };
  services.push(service);
  res.status(201).json(service);
});

app.listen(3000, () => {
  console.log("Server running on http://localhost:3000");
});