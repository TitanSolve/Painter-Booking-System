import express from "express";
import cors from "cors";
import morgan from "morgan";
import dotenv from "dotenv";
import { sequelize } from "./models/index.js";
import authRouter from "./routes/auth.js";
import availabilityRouter from "./routes/availability.js";
import bookingsRouter from "./routes/bookings.js";

dotenv.config();
const app = express();

app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

app.get("/", (_req, res) => res.json({ ok: true, name: "Painter Booking API (Sequelize)" }));

app.use("/auth", authRouter);
app.use("/availability", availabilityRouter);
app.use("/", bookingsRouter);

const PORT = process.env.PORT || 4000;

async function start() {
  await sequelize.sync();
  app.listen(PORT, () => console.log(`API running at http://localhost:${PORT}`));
}

start().catch(err => {
  console.error("Failed to start server:", err);
  process.exit(1);
});