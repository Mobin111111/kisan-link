# Kisan Link — Omni

Agricultural marketplace connecting farmers and buyers. Monorepo: `frontend/` (React + Vite + Tailwind) + `backend/` (Express + Prisma + PostgreSQL on Supabase).

## Deploy — current snapshot (Steps 1-3 complete)

Steps done: Prisma schema + Supabase wiring, JWT auth (farmer/buyer), CRUD for `CropListing` + `Requirement` with JWT/role/ownership guards. No matching/revenue logic yet, frontend still on mock data (Step 7 will wire it).

### 1) Prerequisites

- Supabase project (PostgreSQL). Create one at supabase.com → copy **Connection string (pooler, port 6543)** from Settings → Database.
- `JWT_SECRET`: generate with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.

### 2) Backend — deploy (Render / Fly / any Node host)

Required env vars:

```
DATABASE_URL=postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres
JWT_SECRET=<random 32+ hex>
FRONTEND_URL=https://your-frontend.vercel.app,https://other.allowed.origin  # comma-separated; omit in dev
PORT=3001
NODE_ENV=production
```

Build & start:

```
npm --prefix backend ci
npm --prefix backend run build        # tsc
# On first deploy / after schema change:
npx --prefix backend prisma migrate deploy
# Or use the Docker CMD / start:migrate script: prisma migrate deploy && node dist/index.js
npm --prefix backend start
```

Health checks: `GET /health` (app), `GET /health/db` (Prisma → Postgres).

Local dev: set `DATABASE_URL` + `JWT_SECRET` in `backend/.env` (see `backend/.env.example`), then `npx --prefix backend prisma migrate dev --name init` + `npm --prefix backend run dev`.

### 3) Frontend — deploy (Vercel / Netlify / Render)

- Build: `npm --prefix frontend ci && npm --prefix frontend run build` → `frontend/dist/`
- Env (build-time): `VITE_API_URL=https://your-backend.onrender.com` — if unset, frontend keeps using mock data and calls `/api/*` via Vite proxy in local dev (`vite.config.ts` proxies `/api` → `http://localhost:3001`).
- SPA: all routes fall back to `index.html` — `vercel.json` + `frontend/Dockerfile` handle this.
- Local dev: `npm --prefix frontend run dev` (no `VITE_API_URL` needed; keep `FRONTEND_URL` unset on backend for permissive CORS).

### 4) Docker (optional)

```
docker build -f backend/Dockerfile -t kisanlink-backend backend/
docker build -f frontend/Dockerfile --build-arg VITE_API_URL=https://your-backend.onrender.com -t kisanlink-frontend frontend/
```

Or use `render.yaml` (Render Blueprint) — set `DATABASE_URL`, `JWT_SECRET`, `FRONTEND_URL`, `VITE_API_URL` as `sync: false` secrets in dashboard.

### 5) Verification

```
# Backend
curl https://your-backend.onrender.com/health
curl https://your-backend.onrender.com/health/db

# Auth smoke
curl -X POST https://your-backend.onrender.com/api/auth/signup -H 'Content-Type: application/json' \
  -d '{"phone":"9876543210","password":"secret123","name":"Test Farmer","role":"farmer","location":"Sehore, MP"}'

# Tests (no DB needed — hoisted mocks)
npm --prefix backend test
npm --prefix backend run build && npx --prefix backend tsc --noEmit
npm --prefix frontend run build
```

### Project docs

`AGENTS.md` `PRD.md` `ARCHITECTURE.md` `DESIGN.md` `RULES.md` `MEMORY.md` `DECISIONS.md` `TESTING.md` are the source of truth.

Roadmap: Step 4 Net Revenue + Match Score → Step 5 matching/best-place-to-sell APIs → Step 6 seed → Step 7 frontend real API → Step 8 Twilio/IVR.
