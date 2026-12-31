# Helpdesk Lite

A small support desk: customers open tickets, agents answer them and change their status.

| Part | Stack | Folder |
|---|---|---|
| API | Node 20, Express 5, Prisma 6, PostgreSQL | `backend/` |
| Web | React 19, Vite 6, TypeScript | `frontend/` |

## Run locally

You need Node 20 and an empty PostgreSQL database.

```bash
cd backend
cp .env.example .env     # set DATABASE_URL and JWT_SECRET
npm install
npm run dev              # applies migrations, adds demo data, starts http://localhost:4000

cd ../frontend
npm install
npm run dev              # http://localhost:5173, forwards /api to port 4000
```

## Demo accounts

Created by `backend/prisma/seed.ts` when the database has no users. The password is `helpdesk-demo` for all of them.

| Email | Role |
|---|---|
| `agent@example.com` | Agent |
| `casey@example.com` | Customer |
| `robin@example.com` | Customer |

## Tests

```bash
cd backend && npm test   # needs no database
```
