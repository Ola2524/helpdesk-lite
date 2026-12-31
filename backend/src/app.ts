import express, { type NextFunction, type Request, type Response } from "express";
import { authRoutes } from "./auth.routes.js";
import { ticketRoutes } from "./tickets.routes.js";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "100kb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });
  app.use("/api/auth", authRoutes);
  app.use("/api/tickets", ticketRoutes);

  app.use((error: Error & { status?: number }, _req: Request, res: Response, _next: NextFunction) => {
    const status = error.status ?? 500;
    if (status >= 500) console.error(error);
    res.status(status).json({ error: status >= 500 ? "Something went wrong" : "Bad request" });
  });
  return app;
}
