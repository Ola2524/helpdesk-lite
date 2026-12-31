// Demo data for local development. Does nothing when the database already has users.
import "dotenv/config";
import { PrismaClient, type TicketStatus } from "@prisma/client";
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

const prisma = new PrismaClient();

async function main() {
  if (process.env.NODE_ENV === "production") throw new Error("The demo seed must not run in production");
  if ((await prisma.user.count()) > 0) return;

  const passwordHash = await hashPassword(DEMO_PASSWORD);
  const agent = await prisma.user.create({
    data: { email: "agent@example.com", name: "Avery Agent", role: "AGENT", passwordHash },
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
