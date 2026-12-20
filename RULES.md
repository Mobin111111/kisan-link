# RULES.md — Coding Rules for Kisan Link

## Naming conventions
- Variables & functions: `camelCase`
- React components: `PascalCase`
- File names for components: `PascalCase.tsx`
- Routes/URLs: `kebab-case` (e.g. `/farmer/best-place-to-sell`)
- Database tables/columns (Prisma/Postgres): `snake_case` at the DB level is
  fine; Prisma model fields can stay `camelCase` in the schema, mapped via
  `@map` if needed — pick one convention and stay consistent across the schema
- Constants: `UPPER_SNAKE_CASE`

## What NOT to build (see PRD.md §3 and AGENTS.md for full context)
- No real payment gateway / escrow / UPI
- No SMS OTP / WhatsApp API
- No complex AI chatbot
- No real-time Socket.IO
- No paid/expensive third-party APIs
- No ML models — matching and net-revenue logic are deterministic formulas
  (ARCHITECTURE.md), implemented as plain functions, unit-testable, no
  training data or model files involved

## Formula integrity
- The Net Revenue formula and Match Score formula (ARCHITECTURE.md) are the
  product's core USP. Do not approximate, simplify, or "eyeball" these in
  code — implement exactly as specified, and write unit tests for them
  (see TESTING.md) before building UI on top of them.
- If a formula needs to change, that's a DECISIONS.md-worthy change — record
  why, not just what.

## Scope discipline
- Build MVP features (PRD.md §2) in the stated order. Do not jump ahead to
  Phase 2 features (PRD.md §3) even if they seem quick — they tend to pull in
  dependencies (payment SDKs, telephony SDKs) that bloat the MVP.
- If the AI coding agent or a reviewer AI suggests adding something from the
  "Future Features" list, flag it back to the human rather than silently
  implementing it.

## Data & privacy
- Do not log or store more phone/personal data than the schema requires.
- Mock/demo data should be clearly distinguishable from real data (e.g. a
  `is_seed_data` flag or a separate seed script) so it's never confused with
  real farmer/buyer entries once real users exist.

## Git / workflow
- GitHub is the single source of truth. All AI tools reference and edit the
  same repository — no parallel/divergent codebases per tool.
- Commit messages should state what changed and why in one line each —
  useful for reconstructing DECISIONS.md later if something wasn't logged
  at the time.
