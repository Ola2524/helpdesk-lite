import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { prisma } from "./db.js";

const COOKIE = "session";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export interface SessionUser {
  id: number;
  email: string;
  name: string;
  role: "CUSTOMER" | "AGENT";
}

function secret(): string {
  const value = process.env.JWT_SECRET;
  if (!value) throw new Error("JWT_SECRET is not set");
  return value;
}

// SameSite=None and Partitioned keep the session working when the app is shown inside another site's frame.
const cookieOptions = { httpOnly: true, secure: true, sameSite: "none", partitioned: true, path: "/" } as const;

export function createToken(userId: number): string {
  return jwt.sign({}, secret(), { subject: String(userId), expiresIn: MAX_AGE_SECONDS });
}

export function startSession(res: Response, userId: number): void {
  res.cookie(COOKIE, createToken(userId), { ...cookieOptions, maxAge: MAX_AGE_SECONDS * 1000 });
}

export function endSession(res: Response): void {
  res.clearCookie(COOKIE, cookieOptions);
}

function readToken(req: Request): string | undefined {
  const cookies = (req.headers.cookie ?? "").split(";").map((part) => part.trim());
  return cookies.find((part) => part.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
}

export async function requireUser(req: Request, res: Response, next: NextFunction): Promise<void> {
  const token = readToken(req);
  let userId: number | undefined;
  try {
    if (token) userId = Number((jwt.verify(token, secret(), { algorithms: ["HS256"] }) as jwt.JwtPayload).sub);
  } catch {
    userId = undefined;
  }
  const user = userId
    ? await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, email: true, name: true, role: true },
      })
    : null;
  if (!user) {
    res.status(401).json({ error: "Sign in first" });
    return;
  }
  res.locals.user = user;
  next();
}

export function requireAgent(_req: Request, res: Response, next: NextFunction): void {
  if ((res.locals.user as SessionUser).role !== "AGENT") {
    res.status(403).json({ error: "Only support agents can do this" });
    return;
  }
  next();
}
