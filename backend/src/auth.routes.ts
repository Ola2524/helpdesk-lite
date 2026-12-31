import { Router } from "express";
import { prisma } from "./db.js";
import { verifyPassword } from "./password.js";
import { endSession, requireUser, startSession } from "./session.js";

export const authRoutes = Router();

authRoutes.post("/login", async (req, res) => {
  const { email, password } = req.body ?? {};
  if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
    res.status(400).json({ error: "Email and password are required" });
    return;
  }
  const user = await prisma.user.findUnique({ where: { email: email.trim().toLowerCase() } });
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    res.status(401).json({ error: "Wrong email or password" });
    return;
  }
  startSession(res, user.id);
  res.json({ id: user.id, email: user.email, name: user.name, role: user.role });
});

authRoutes.post("/logout", (_req, res) => {
  endSession(res);
  res.status(204).end();
});

authRoutes.get("/me", requireUser, (_req, res) => {
  res.json(res.locals.user);
});
