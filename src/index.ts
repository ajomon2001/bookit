import express from "express";
import servicesRouter from "./routes/services";
import bookingsRouter from "./routes/bookings";
import authRouter from "./routes/auth";
import { requireAuth } from "./middleware/auth";
const app = express();
app.use(express.json());

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/services", servicesRouter);
app.use("/bookings", requireAuth, bookingsRouter);
app.listen(3000, () => {
  console.log("Server running on http://localhost:3000");
app.use("/auth", authRouter);
});