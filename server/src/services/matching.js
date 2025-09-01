import { Availability, Booking, User, Op } from "../models/index.js";

export async function findBestPainter(startISO, endISO) {
  const start = new Date(startISO);
  const end = new Date(endISO);

  const slots = await Availability.findAll({
    where: { startTime: { [Op.lte]: start }, endTime: { [Op.gte]: end } },
    raw: true
  });
  if (slots.length === 0) return null;

  const now = new Date();
  const windowEnd = new Date(now.getTime() + 30*24*3600*1000);

  const stats = {};
  for (const s of slots) {
    const pid = s.painterId;
    if (stats[pid] == null) {
      const bookings = await Booking.findAll({
        where: {
          painterId: pid,
          status: "confirmed",
          endTime: { [Op.gte]: now },
          startTime: { [Op.lte]: windowEnd }
        },
        raw: true
      });
      let totalMs = 0;
      for (const b of bookings) totalMs += Math.max(0, +new Date(b.endTime) - +new Date(b.startTime));
      stats[pid] = totalMs;
    }
  }

  slots.sort((a,b) => {
    const da = stats[a.painterId] ?? 0;
    const db = stats[b.painterId] ?? 0;
    if (da !== db) return da - db;
    if (+new Date(a.endTime) !== +new Date(b.endTime)) return +new Date(a.endTime) - +new Date(b.endTime);
    return String(a.painterId).localeCompare(String(b.painterId));
  });

  return slots[0];
}

export async function consumeAvailability(slotId, startISO, endISO) {
  const slot = await Availability.findByPk(slotId);
  if (!slot) return;
  const s = +slot.startTime;
  const e = +slot.endTime;
  const bs = +new Date(startISO);
  const be = +new Date(endISO);

  await slot.destroy();

  if (bs > s) {
    await Availability.create({ painterId: slot.painterId, startTime: new Date(s), endTime: new Date(bs) });
  }
  if (be < e) {
    await Availability.create({ painterId: slot.painterId, startTime: new Date(be), endTime: new Date(e) });
  }
}

export async function recommendClosestSlot(startISO, endISO) {
  const durationMs = +new Date(endISO) - +new Date(startISO);
  const reqStartMs = +new Date(startISO);
  const slots = await Availability.findAll({ raw: true });
  if (slots.length === 0) return null;

  let best = null, bestDelta = Infinity;
  for (const s of slots) {
    const ss = +new Date(s.startTime);
    const se = +new Date(s.endTime);
    if (se - ss < durationMs) continue;
    let candStart = Math.max(ss, reqStartMs);
    if (candStart + durationMs > se) candStart = se - durationMs;
    const candEnd = candStart + durationMs;
    const delta = Math.abs(candStart - reqStartMs);
    if (delta < bestDelta) {
      bestDelta = delta;
      best = { slotId: s.id, painterId: s.painterId, startTime: new Date(candStart).toISOString(), endTime: new Date(candEnd).toISOString() };
    }
  }
  if (!best) return null;
  const painter = await User.findByPk(best.painterId, { raw: true });
  return { ...best, painter: painter ? { id: painter.id, name: painter.name } : null };
}