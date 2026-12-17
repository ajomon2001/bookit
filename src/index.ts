import express from "express";
import servicesRouter from "./routes/services";
import bookingsRouter from "./routes/bookings";

const app = express();
app.use(express.json());

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/services", servicesRouter);
app.use("/bookings", bookingsRouter);

app.listen(3000, () => {
  console.log("Server running on http://localhost:3000");
});