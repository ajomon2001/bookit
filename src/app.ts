import path from "node:path";
import express from "express";
import servicesRouter from "./routes/services";
import bookingsRouter from "./routes/bookings";
import authRouter from "./routes/auth";
import { requireAuth } from "./middleware/auth";
export const app = express();
app.use(express.json());

const apiRouter = express.Router();

apiRouter.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

apiRouter.use("/services", servicesRouter);
apiRouter.use("/bookings", requireAuth, bookingsRouter);
apiRouter.use("/auth", authRouter);

app.use("/api", apiRouter);

app.use(express.static(path.resolve(__dirname, "../client/dist")));