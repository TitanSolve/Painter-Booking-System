import { Router } from "express";
import { Availability, Booking, User, Op } from "../models/index.js";

const router = Router();

router.use(async (req, res, next) => {
  const token = (req.headers.authorization || "").replace("Bearer ", "").trim();
  if (!token) return res.status(401).json({ error: "Missing token" });
  const user = await User.findOne({ where: { token } });
  if (!user) return res.status(401).json({ error: "Invalid token" });
  req.user = user;
  next();
});

function validateRange(startTime, endTime) {
  const s = new Date(startTime).getTime();
  const e = new Date(endTime).getTime();
  if (!isFinite(s) || !isFinite(e)) return "Invalid time format";
  if (e <= s) return "endTime must be after startTime";
  return null;
}

router.post("/", async (req, res) => {
  if (req.user.role !== "painter") return res.status(403).json({ error: "Painter role required" });
  const { startTime, endTime } = req.body || {};
  const err = validateRange(startTime, endTime);
  if (err) return res.status(400).json({ error: err });

  const s = new Date(startTime);
  const e = new Date(endTime);

  // Overlap check: (start < e) and (end > s)
  const overlap = await Availability.findOne({
    where: {
      painterId: req.user.id,
      startTime: { [Op.lt]: e },
      endTime: { [Op.gt]: s }
    }
  });
  if (overlap) return res.status(409).json({ error: "Overlaps with existing availability" });

  const bOverlap = await Booking.findOne({
    where: {
      painterId: req.user.id,
      status: "confirmed",
      startTime: { [Op.lt]: e },
      endTime: { [Op.gt]: s }
    }
  });
  if (bOverlap) return res.status(409).json({ error: "Overlaps with an existing booking" });

  const rec = await Availability.create({ painterId: req.user.id, startTime: s, endTime: e });
  res.json({ id: rec.id, painterId: req.user.id, startTime: rec.startTime.toISOString(), endTime: rec.endTime.toISOString() });
});

router.get("/me", async (req, res) => {
  if (req.user.role !== "painter") return res.status(403).json({ error: "Painter role required" });
  const rows = await Availability.findAll({ where: { painterId: req.user.id }, order: [["startTime","ASC"]] });
  res.json(rows.map(r => ({ id: r.id, startTime: r.startTime.toISOString(), endTime: r.endTime.toISOString() })));
});

export default router;