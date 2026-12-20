# MEMORY.md — Project Context (keep this updated every session)

> This file is meant to be read at the start of every new AI session and
> updated at the end of meaningful work. Treat it as the project's running
> short-term memory — not a full history (that's what git log and
> DECISIONS.md are for).

## Current state (update this section as things change)
- [2026-12-19] Messaging & Offers Backend: Implemented messaging service (`message.service.ts`) and routes (`message.routes.ts`) linked to transactions. Offers/Negotiation flow verified as complete.""",
9: - Project renamed from **AgriMatch** to **Kisan Link**.""",
oldString:
- Stage: **Steps 1-10 complete (`list -> match -> offer -> transaction` + Profile Edit + Public Leaflet Market Map + Farmer/Buyer Analytics + Admin Dashboard)**. Live Supabase DB connected & verified.
- **Steps completed**: Step 1 Prisma/Postgres schema + migration, Step 2 JWT Auth, Step 3 CRUD (farmer listings + buyer requirements), Step 4 Revenue/Match engines, Step 5 Market Match APIs, Step 6 MP demo seed, Step 7 Frontend wired to real backend, Step 8 Offers & Negotiation + Transaction Tracking APIs & live UI wiring, Step 9 Profile Edit (`PATCH /api/auth/me`), Counterparty Profile (`GET /api/market/users/:id`), MP Geo Lookup, and Public `/market-map` (Leaflet + OpenStreetMap), Step 10 Analytics (`GET /api/analytics/me`) & Admin Dashboard (`/admin`, `GET /api/admin/overview`, `PATCH /api/admin/users/:id/verify`, `PATCH /api/admin/listings/:id/status`, demo admin `9900000001`).
- **Live DB**: Supabase pooler (6543 pgbouncer / 5432 direct), 6 models, 7 enums, 15 demo users (8 farmers 9000000001-0008 + 6 buyers 9100000001-0006 + 1 admin 9900000001), 14 crop listings, 11 buyer requirements.
- **Still pending in MVP (PRD.md §2)**: Basic messaging (needs DB model), Reviews/ratings persistence (currently local state only, needs DB model).
- **Not built (out of MVP scope — Phase 2+)**: Real payment gateway/escrow/UPI, Twilio IVR (concept demo only), SMS/WhatsApp, Socket.IO, ML matching.
- A concept-only IVR (voice call) demo was prototyped separately using
  Twilio + keypad (DTMF) input — NOT natural speech recognition — explicitly
  as a "Phase 2 roadmap" talking point for presentations, not a built MVP
  feature. Do not treat it as done or as part of the core app.
- Full feature list, 44-route spec, and 15-screen UI reference image exist
  and are the source of truth (see PRD.md and DESIGN.md).

## Known constraints to keep re-reading
- Builder is beginner/intermediate — wants to learn while building, not just
  receive finished code (see AGENTS.md).
- Tight timeline pressure has been a recurring theme — prioritize a working
  core loop (list → match → offer → transaction) over feature breadth.
- The AI coding agent tool in use has hit usage/quota limits mid-project
  before. If a session seems to be running low on quota, batch remaining
  work into fewer, larger, well-specified tasks rather than many small ones.

## Update log (append new entries here, most recent on top)
- [2026-12-17] Step 10 Analytics & Admin Dashboard: Added `analytics.service.ts` + `analytics.routes.ts` (`GET /api/analytics/me`), `admin.service.ts` + `admin.routes.ts` (`GET /api/admin/overview`, `PATCH /api/admin/users/:id/verify`, `PATCH /api/admin/listings/:id/status`), seeded demo admin (`9900000001` / `Demo@1234`), added `analytics-admin.test.ts`, built `AnalyticsSection.tsx` (in `FarmerDashboard` + `BuyerDashboard`) and `AdminDashboard.tsx` (`/admin`), wired `admin` role in `App.tsx`, `LoginPage.tsx`, `Navbar.tsx`, `BottomTabBar.tsx`, `AppLayout.tsx`.
- [2026-12-17] Step 9 Profile & Public Market Map: Added MP district geo lookup (`resolveLocationCoords` in `logistics.helper.ts`, wired into `signup` + `updateProfile`), `PATCH /api/auth/me`, `GET /api/market/overview` (public, no PII), and `GET /api/market/users/:id`. Installed `leaflet` + `@types/leaflet` and built `/market-map` (`MarketMapPage.tsx` with OpenStreetMap + crop/supply-demand filters). Wired live `FarmerProfile`, `BuyerProfile` (both buyer self-profile and farmer-side counterparty profile). Fixed `render.yaml` (`DIRECT_URL`) and `testConnection.ts` (`testPhone` length).
- [2026-12-10] Step 8 Core Loop (Offers, Negotiation & Transactions): Added shared `src/services/logistics.helper.ts`, enriched `market-match.service.ts` with buyer/farmer IDs & locations, implemented `offer.service.ts` + `offer.routes.ts` (`POST /api/offers`, `GET /api/offers`, `POST /api/offers/:id/respond` with turn-based 3-round counter-offer & atomic accept->Transaction creation + listing `sold` update), implemented `transaction.service.ts` + `transaction.routes.ts` (`GET /api/transactions`, `PATCH /api/transactions/:id/stage` with strict stage progression & `totalTransactions` increment). Added `offers-transactions.test.ts` (172/172 tests pass). Wired `FarmerContext`, `BuyerContext`, `MatchedFarmers`, `Compare`, `FarmerProfileBuyer`, `Offers`, `OffersSent`, `Transaction`, `BuyerTransactions`, `Navbar`, `BottomTabBar`, and `App.tsx` (`/farmer/crops`) to live APIs.
- [2026-09-16] Steps 1-7 all verified on live Supabase DB. Test Tomato records cleaned up. Backend running pid 21612 on :3001. MEMORY.md updated. All 135 tests pass, tsc 0 errors, vite build success. Ready for Step 8 (Twilio/IVR) only after explicit go.
- [2026-09-16] Step 7 Frontend wiring complete: AuthContext (login/signup/logout/fetchMe), FarmerContext (listings CRUD from API), BuyerContext (matchedFarmers from API), BestPlaceToSell.tsx live-wired, MatchedFarmers.tsx live-wired, all pages use real auth + real backend data. `frontend npx tsc -b` 0 errors, `vite build` success (1908 modules, 402.90kB JS gzipped 110.48kB).
- [2026-09-16] Step 6 Seed data: 14 demo users (8 farmers + 6 buyers) with MP locations (Sehore/Bhopal/Indore/Ujjain/Dewas/Vidisha), 14 crop listings (Wheat/Soybean/Gram/Mustard), 11 buyer requirements, idempotent upsert+deleteMany, `npx tsx prisma/seed.ts` verified PASS on live DB.
- [2026-09-16] Step 5 Market Match APIs: `GET /api/farmer/best-place-to-sell/:listingId` (Haversine distance, transport/handling costs, net revenue ranking) + `GET /api/buyer/matching-farmers/:requirementId` (6-factor weighted score ranking). 12/12 tests pass.
- [2026-09-16] Step 4 Revenue/Match engines: `revenue-engine.ts` (deterministic net revenue formula) + `matching-engine.ts` (6-factor weighted match score, `MATCH_WEIGHTS` sum=1.0). 15/15 tests pass.
- [2026-09-16] Live DB fixes: JWT_SECRET generated, directUrl added, password brackets bug fixed (Mobin%40%2320043%23), migration BOM stripped, `migrate resolve --applied`, `db push --accept-data-loss` applied.
- [2026-09-15] Step 3 CRUD complete: Created src/services/listing.service.ts + requirement.service.ts (validation, buildCreateData, buildUpdateData, ownership-checked getOwn/updateOwn, farmerId/buyerId from JWT never from body). Created src/routes/listing.routes.ts (POST/GET/GET:id/PATCH /api/farmer/listings, authenticate+authorize(farmer)) + requirement.routes.ts (POST/GET/GET:id/PATCH /api/buyer/requirements, authenticate+authorize(buyer)) with 400/401/403/404/500 handling, no raw Prisma leak. Wired into src/app.ts. Fixed req.params.id string[] type + test mock typing. Created src/__tests__/crud.test.ts (31 tests, hoisted Prisma mock for cropListing/requirement) covering create/list/get/patch, cross-owner 403, wrong-role 403, unauth 401, 404, validation 400, ownership-override 400. Combined suite 54/54 ✅, `tsc --noEmit` ✅, `prisma validate` ✅. Real DB migration still blocked — DATABASE_URL placeholder; crud tests use mocked Prisma.
- [2026-09-15] Step 2 JWT Auth complete: Added passwordHash (@map password_hash) to User model. Installed bcryptjs + jsonwebtoken. Created src/lib/jwt.ts (signToken/verifyToken, secret from JWT_SECRET, payload {userId, role}, 7d expiry), src/services/auth.service.ts (hashPassword/comparePassword/sanitizeUser/signup/login), src/middleware/auth.ts (authenticate + authorize(role) with Bearer parsing, type-safe AuthRequest), src/routes/auth.routes.ts (POST /api/auth/signup, POST /api/auth/login, GET /api/auth/me with input validation 400/409/401 handling), src/app.ts factory + refactored src/index.ts to use it. Added JWT_SECRET to .env + .env.example. Created src/__tests__/auth.test.ts (23 tests, mocked Prisma via vi.hoisted, all pass: farmer/buyer signup, bcrypt hash storage, login success/fail, JWT generation/verification, duplicate 409, role 403, expired/malformed/missing token rejection, no passwordHash leak). `prisma validate` ✅, `tsc --noEmit` ✅, `vitest run` 23/23 ✅. migrate still blocked — DATABASE_URL placeholder needs real Supabase pooler URL before `npx prisma migrate dev --name init` can create real DB tables; tests use mocked Prisma so auth logic is verified without DB.
- [2026-09-15] Step 1 Backend Setup (in progress): backend/ scaffolded (Express + Prisma + TS), schema.prisma with 6 models (User, CropListing, Requirement, Offer, Transaction, EscrowRecord) + 7 enums created. Fixed missing reverse relation (removed orphan User.transactions). `prisma validate` ✅, `prisma generate` ✅, `prisma format` ✅, `tsc --noEmit` ✅. Created src/db/client.ts singleton, src/index.ts with /health + /health/db, .env + .env.example + .gitignore + tsconfig.json, folder structure (routes/services/middleware/lib/scripts), testConnection.ts script for DB read/write test. migrate blocked — .env still has placeholder DATABASE_URL (needs real Supabase pooler URL) before `npx prisma migrate dev --name init` can run.
- [Seed entry] Context files created (PRD, AGENTS, DESIGN, ARCHITECTURE,
  RULES, MEMORY, DECISIONS, TESTING) to establish project context for the
  AI coding agent before build begins in earnest.

## How to use this file
When you (the AI agent) finish a session or make a decision that future
sessions need to know about, add a short dated bullet under "Update log."
Keep entries factual and brief — "what changed and why," not a full diary.
