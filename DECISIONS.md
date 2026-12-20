# DECISIONS.md — Why We Chose Things

> Log format: **Decision** — Why — (Date/context if known)

## Tech stack
- **React + TypeScript + Vite + Tailwind (frontend)** — modern, fast dev
  loop, and matches the builder's existing HTML/CSS/JS/React familiarity
  rather than introducing an unfamiliar framework under time pressure.
- **Node.js + Express + TypeScript (backend)** — same language as frontend
  (TypeScript throughout), reduces context-switching for a beginner/
  intermediate builder.
- **PostgreSQL via Prisma, hosted on Supabase** — free tier available,
  Prisma gives type-safe queries which helps a less-experienced developer
  avoid raw-SQL mistakes, Supabase removes DB-hosting setup overhead.
- **Leaflet + OpenStreetMap over Google Maps** — free, no API key billing
  risk, sufficient for the market-map and distance-based features needed.

## Product scope
- **Static/mock-data demo before real backend** — under initial time
  pressure, the fastest path to something demoable was a frontend running
  on mock JSON, deferring real auth/DB/API work. This let the net-revenue
  comparison (the core USP) be shown convincingly before the full stack
  existed.
- **Matching and net-revenue logic as deterministic formulas, not ML** —
  explicit MVP exclusion of "complex ML." The formulas (ARCHITECTURE.md)
  are transparent, testable, and explainable to judges/users — an ML model
  would add complexity and reduce explainability without a clear benefit
  at this stage.
- **Escrow/payment gateway, SMS OTP, WhatsApp API deferred to Phase 2** —
  these were explicitly excluded from MVP scope early on to control build
  complexity and avoid paid-API costs. Any architecture document or diagram
  that mentions these should be read as *future scope*, not current build
  scope — this was a real inconsistency in early planning docs that this
  decision resolves going forward.

## Voice / IVR feature
- **Keypad (DTMF) demo instead of natural speech recognition** — a live
  voice-call concept demo was needed for a presentation, but full speech
  recognition (STT) on Indian rural telephony, in Hinglish/regional
  dialects, is a genuinely hard, multi-week+ problem — confirmed by how
  even funded, single-language voice-AI startups describe it as their
  central struggle. Keypad input proves the same end-to-end pipeline
  (call → data capture → DB write → match lookup → spoken response)
  without gambling a live demo on an unsolved accuracy problem.
- **"Instant match on the same call" reframed as "instant listing +
  callback when matched"** — a genuine live match requires a matching
  buyer requirement to already exist in the database at call time. Most
  calls will not find one instantly in a real marketplace. Promising a
  guaranteed live match overstates what the architecture can honestly
  deliver; the callback framing is accurate and still compelling.
- **Voice feature is explicitly Phase 2 / roadmap, not MVP** — building a
  real STT+NLU+matching+TTS pipeline is a harder engineering problem than
  the "complex AI chatbot" the MVP already excludes, not a simpler one.
  Keeping it off the MVP list avoids scope creep into an already
  time-constrained build.

## Tooling
- **One AI coding agent as Main Developer AI**, with other AI tools used as
  specialist reviewers rather than parallel code-owners — keeps GitHub as
  a single source of truth instead of fragmenting the codebase across
  multiple AI-generated versions.
- **OmniRoute considered for the main coding agent's quota issues, redirected
  instead to VS Code + Cline** — the primary coding agent tool in use has no
  officially supported custom model/provider hook; the only way to route
  OmniRoute through it is an unofficial internal-API patch, which is risky
  given that tool's own quota system has had documented bugs. Using
  OmniRoute with an officially supported tool (Cline in VS Code) gets the
  same free-tier/fallback benefit without the fragile hack.
