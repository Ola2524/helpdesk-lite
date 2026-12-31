import { Prisma, TicketPriority, TicketStatus } from "@prisma/client";
import { Router } from "express";
import { prisma } from "./db.js";
import { requireAgent, requireUser, type SessionUser } from "./session.js";

const PAGE_SIZE = 10;

export const ticketRoutes = Router();
ticketRoutes.use(requireUser);

function isStatus(value: unknown): value is TicketStatus {
  return typeof value === "string" && Object.hasOwn(TicketStatus, value);
}

function isPriority(value: unknown): value is TicketPriority {
  return typeof value === "string" && Object.hasOwn(TicketPriority, value);
}

function text(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function parseId(value: unknown): number | null {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 && id <= 2_147_483_647 ? id : null;
}

ticketRoutes.get("/", async (req, res) => {
  const user = res.locals.user as SessionUser;
  const page = Math.min(Math.max(1, Math.floor(Number(req.query.page)) || 1), 100_000);
  const q = text(req.query.q, 100);

  // Customers see their own tickets, agents see all of them.
  const visible: Prisma.TicketWhereInput = user.role === "AGENT" ? {} : { requesterId: user.id };
  const where: Prisma.TicketWhereInput = { ...visible };
  if (isStatus(req.query.status)) where.status = req.query.status;
  if (isPriority(req.query.priority)) where.priority = req.query.priority;
  if (q) where.subject = { contains: q, mode: "insensitive" };

  const [items, total] = await Promise.all([
    prisma.ticket.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { requester: { select: { name: true } } },
    }),
    prisma.ticket.count({ where }),
  ]);
  res.json({ items, total, page, pageSize: PAGE_SIZE });
});

ticketRoutes.post("/", async (req, res) => {
  const user = res.locals.user as SessionUser;
  const subject = text(req.body?.subject, 200);
  const body = text(req.body?.body, 5000);
  if (!subject || !body) {
    res.status(400).json({ error: "Subject and description are required" });
    return;
  }
  const priority = isPriority(req.body?.priority) ? req.body.priority : "NORMAL";
    const ticket = await prisma.ticket.create({ data: { subject, body, priority, requesterId: user.id } });
  res.status(201).json(ticket);
});

ticketRoutes.get("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  const ticket = id
    ? await prisma.ticket.findUnique({
        where: { id },
        include: {
          requester: { select: { name: true, email: true } },
          comments: { orderBy: { createdAt: "asc" }, include: { author: { select: { name: true, role: true } } } },
        },
      })
    : null;
  if (!ticket) {
    res.status(404).json({ error: "Ticket not found" });
    return;
  }
  res.json(ticket);
});

ticketRoutes.patch("/:id", requireAgent, async (req, res) => {
  const id = parseId(req.params.id);
  const data: Prisma.TicketUpdateInput = {};
  if (isStatus(req.body?.status)) data.status = req.body.status;
  if (isPriority(req.body?.priority)) data.priority = req.body.priority;
  if (!data.status && !data.priority) {
    res.status(400).json({ error: "Provide a status or priority" });
    return;
  }
  if (!id || !(await prisma.ticket.findUnique({ where: { id }, select: { id: true } }))) {
    res.status(404).json({ error: "Ticket not found" });
    return;
  }
  res.json(await prisma.ticket.update({ where: { id }, data }));
});

ticketRoutes.post("/:id/comments", async (req, res) => {
  const user = res.locals.user as SessionUser;
  const id = parseId(req.params.id);
  const body = text(req.body?.body, 5000);
  if (!body) {
    res.status(400).json({ error: "Write a reply first" });
    return;
  }
  if (!id || !(await prisma.ticket.findUnique({ where: { id }, select: { id: true } }))) {
    res.status(404).json({ error: "Ticket not found" });
    return;
  }
  const comment = await prisma.comment.create({
    data: { body, ticketId: id, authorId: user.id },
    include: { author: { select: { name: true, role: true } } },
  });
  res.status(201).json(comment);
});
