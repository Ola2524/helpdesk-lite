import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({
  user: { findUnique: vi.fn() },
  ticket: { findMany: vi.fn(), count: vi.fn(), create: vi.fn(), findUnique: vi.fn(), update: vi.fn() },
}));
vi.mock("../src/db.js", () => ({ prisma: db }));

process.env.JWT_SECRET = "test-secret";
const { createApp } = await import("../src/app.js");
const { hashPassword } = await import("../src/password.js");
const { createToken } = await import("../src/session.js");

const app = createApp();
const customer = { id: 2, email: "casey@example.com", name: "Casey", role: "CUSTOMER" };
const cookie = `session=${createToken(customer.id)}`;

beforeEach(() => {
  vi.resetAllMocks();
});

describe("auth", () => {
  it("signs in with the right password and sets an httpOnly cookie", async () => {
    db.user.findUnique.mockResolvedValue({ ...customer, passwordHash: await hashPassword("secret") });
    const res = await request(app).post("/api/auth/login").send({ email: customer.email, password: "secret" });
    expect(res.status).toBe(200);
    expect(res.body).toEqual(customer);
    expect(res.headers["set-cookie"][0]).toMatch(/^session=.+HttpOnly/);
  });

  it("refuses a wrong password", async () => {
    db.user.findUnique.mockResolvedValue({ ...customer, passwordHash: await hashPassword("secret") });
    const res = await request(app).post("/api/auth/login").send({ email: customer.email, password: "wrong" });
    expect(res.status).toBe(401);
  });

  it("refuses requests without a session", async () => {
    expect((await request(app).get("/api/tickets")).status).toBe(401);
  });
});

describe("tickets", () => {
  it("creates a ticket for the signed-in user", async () => {
    db.user.findUnique.mockResolvedValue(customer);
    db.ticket.create.mockResolvedValue({ id: 1 });
    const res = await request(app).post("/api/tickets").set("Cookie", cookie).send({ subject: " Help ", body: "Broken" });
    expect(res.status).toBe(201);
    expect(db.ticket.create).toHaveBeenCalledWith({ data: { subject: "Help", body: "Broken", priority: "NORMAL", requesterId: 2 } });
  });

  it("does not let a customer change the status", async () => {
    db.user.findUnique.mockResolvedValue(customer);
    const res = await request(app).patch("/api/tickets/1").set("Cookie", cookie).send({ status: "CLOSED" });
    expect(res.status).toBe(403);
    expect(db.ticket.update).not.toHaveBeenCalled();
  });
});

describe("ticket list filtering", () => {
  it("counts only the filtered tickets", async () => {
    db.user.findUnique.mockResolvedValue(customer);
    db.ticket.findMany.mockResolvedValue([]);
    db.ticket.count.mockResolvedValue(3);
    const res = await request(app).get("/api/tickets?status=OPEN").set("Cookie", cookie);
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(3);
    expect(db.ticket.count).toHaveBeenCalledWith({ where: { requesterId: 2, status: "OPEN" } });
  });

  it("searches subjects case-insensitively", async () => {
    db.user.findUnique.mockResolvedValue(customer);
    db.ticket.findMany.mockResolvedValue([]);
    db.ticket.count.mockResolvedValue(0);
    const res = await request(app).get("/api/tickets?q=invoice").set("Cookie", cookie);
    expect(res.status).toBe(200);
    expect(db.ticket.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ subject: { contains: "invoice", mode: "insensitive" } }),
      }),
    );
  });
});
