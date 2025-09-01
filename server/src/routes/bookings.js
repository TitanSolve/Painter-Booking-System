import { Router } from "express";
import { Booking, User } from "../models/index.js";
import { findBestPainter, consumeAvailability, recommendClosestSlot } from "../services/matching.js";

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

router.post("/booking-request", async (req, res) => {
  if (req.user.role !== "customer") return res.status(403).json({ error: "Customer role required" });
  const { startTime, endTime } = req.body || {};
  const err = validateRange(startTime, endTime);
  if (err) return res.status(400).json({ error: err });

  const startISO = new Date(startTime).toISOString();
  const endISO = new Date(endTime).toISOString();

  const bestSlot = await findBestPainter(startISO, endISO);
  if (!bestSlot) {
    const suggestion = await recommendClosestSlot(startISO, endISO);
    if (suggestion) {
      return res.json({
        error: "No painters are available for the requested time slot.",
        suggestedSlot: {
          painter: suggestion.painter,
          startTime: suggestion.startTime,
          endTime: suggestion.endTime
        }
      });
    }
    return res.json({ error: "No painters are available for the requested time slot." });
  }

  const booking = await Booking.create({
    painterId: bestSlot.painterId,
    customerId: req.user.id,
    startTime: new Date(startISO),
    endTime: new Date(endISO),
    status: "confirmed"
  });

  await consumeAvailability(bestSlot.id, startISO, endISO);

  const painter = await User.findByPk(bestSlot.painterId);
  res.json({
    bookingId: booking.id,
    painter: { id: painter.id, name: painter.name },
    startTime: booking.startTime.toISOString(),
    endTime: booking.endTime.toISOString(),
    status: booking.status
  });
});

router.get("/bookings/me", async (req, res) => {
  if (req.user.role === "painter") {
    const rows = await Booking.findAll({
      where: { painterId: req.user.id },
      include: [{ model: User, as: "customer", attributes: ["name"] }],
      order: [["startTime","ASC"]]
    });
    return res.json(rows.map(b => ({
      id: b.id, customerName: b.customer?.name || "Unknown",
      startTime: b.startTime.toISOString(), endTime: b.endTime.toISOString(), status: b.status
    })));
  } else {
    const rows = await Booking.findAll({
      where: { customerId: req.user.id },
      include: [{ model: User, as: "painter", attributes: ["name"] }],
      order: [["startTime","ASC"]]
    });
    return res.json(rows.map(b => ({
      id: b.id, painterName: b.painter?.name || "Unknown",
      startTime: b.startTime.toISOString(), endTime: b.endTime.toISOString(), status: b.status
    })));
  }
});

export default router;