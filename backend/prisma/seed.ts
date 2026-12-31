// Demo data for local development. Does nothing when the database already has users.
import { readFileSync } from "node:fs";
import "dotenv/config";
import { PrismaClient, type TicketPriority, type TicketStatus } from "@prisma/client";
import { hashPassword } from "../src/password.js";

const DEMO_PASSWORD = "helpdesk-demo";

const subjects = [
  "Cannot reset my password",
  "Invoice shows the wrong VAT number",
  "Export to Excel is empty",
  "App is slow on Monday mornings",
  "Please add a dark theme",
  "Email notifications arrive twice",
  "Login page is blank in Safari",
  "How do I change my company name?",
  "Refund for order 1042",
  "Attachment upload fails above 5 MB",
  "Two-factor code never arrives",
  "Billing address cannot be edited",
];
const statuses: TicketStatus[] = ["OPEN", "OPEN", "PENDING", "CLOSED"];
const priorities: TicketPriority[] = ["LOW", "NORMAL", "HIGH", "NORMAL"];

const prisma = new PrismaClient();

interface TestAccount {
  readonly email: string;
  readonly password: string;
  readonly role: string;
}

// Test accounts live in the repo root (.syntera/test-accounts.json), not in committed code.
function loadTestAccounts(): readonly TestAccount[] {
  const candidates = [
    new URL("../../.syntera/test-accounts.json", import.meta.url),
    new URL("../../../.syntera/test-accounts.json", import.meta.url),
    new URL(`file://${process.cwd()}/../.syntera/test-accounts.json`),
  ];
  for (const candidate of candidates) {
    try {
      const raw = readFileSync(candidate, "utf8");
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed as readonly TestAccount[];
    } catch {
      // try the next candidate path
    }
  }
  return [];
}

// Map the file's role field ("customer"/"agent") to the app's roles.
function roleFor(account: TestAccount): "CUSTOMER" | "AGENT" {
  return account.role?.toLowerCase() === "agent" ? "AGENT" : "CUSTOMER";
}

async function ensureTestUsers(): Promise<void> {
  const accounts = loadTestAccounts();
  for (const account of accounts) {
    if (!account.email || !account.password) continue;
    const passwordHash = await hashPassword(account.password);
    await prisma.user.upsert({
      where: { email: account.email },
      update: { passwordHash },
      create: {
        email: account.email,
        name: "Syntera Test",
        role: roleFor(account),
        passwordHash,
      },
    });
  }
}

async function main() {
  if (process.env.NODE_ENV === "production") throw new Error("The demo seed must not run in production");
  // Test accounts are upserted even when users already exist, so the seeded
  // test account is always present regardless of prior demo seeding.
  const isEmpty = (await prisma.user.count()) === 0;
  await ensureTestUsers();
  if (!isEmpty) return;

  const passwordHash = await hashPassword(DEMO_PASSWORD);
  const agent = await prisma.user.create({
    data: { email: "avery@example.com", name: "Avery Agent", role: "AGENT", passwordHash },
  });
  const casey = await prisma.user.create({
    data: { email: "casey@example.com", name: "Casey Customer", passwordHash },
  });
  const robin = await prisma.user.create({
    data: { email: "robin@example.com", name: "Robin Customer", passwordHash },
  });

  const now = Date.now();
  for (let i = 0; i < 24; i++) {
    const subject = subjects[i % subjects.length];
    const createdAt = new Date(now - (24 - i) * 3_600_000);
    await prisma.ticket.create({
      data: {
        subject,
        body: `${subject}. This started yesterday, can you help?`,
        status: statuses[i % statuses.length],
        priority: priorities[i % priorities.length],
        requesterId: i % 3 === 0 ? robin.id : casey.id,
        createdAt,
        comments:
          i % 4 === 0 ? { create: { body: "Thanks, we are looking into it.", authorId: agent.id } } : undefined,
      },
    });
  }
  console.log("Seeded 3 users and 24 tickets");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
