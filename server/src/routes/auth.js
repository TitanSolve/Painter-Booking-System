import { Router } from "express";
import { User } from "../models/index.js";
import crypto from "crypto";

const router = Router();

router.post("/login", async (req, res) => {
  const { name, role } = req.body || {};
  if (!name || !role || !["painter","customer"].includes(role)) {
    return res.status(400).json({ error: "Provide name and role (painter|customer)" });
  }
  let user = await User.findOne({ where: { name, role } });
  if (!user) user = await User.create({ name, role });
  const token = crypto.randomUUID();
  await user.update({ token });
  res.json({ token, user: { id: user.id, name: user.name, role: user.role } });
});

export default router;