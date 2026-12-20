# PRD.md — Kisan Link

## 1. Problem Statement
Farmers in India often sell to the nearest mandi or middleman without knowing whether a
different buyer or mandi would actually net them more money once transport cost is
factored in. A higher headline price at a distant mandi can mean *lower* real profit
after freight. Middlemen also take a cut neither side controls, and there is no simple
tool that tells a farmer, in one place: "here is where you'll actually earn the most."

## 2. Core Features (MVP — build these first, in this order)
1. Farmer & Buyer auth and profiles (JWT-based)
2. Crop listing (farmer): crop, variety, quantity, grade, floor price, harvest date
3. Buyer requirement posting: crop, quantity, target grade, max budget, pickup/delivery preference
4. **Best Place to Sell engine** — this is the core USP. Ranks selling options
   (local buyer pickup / mandi delivery / outstation trader) by **net revenue**
   (price × quantity − transport cost), not headline price.
5. Farmer–buyer matching score (multi-attribute: price, distance, quantity fit,
   grade match, reliability)
6. Buyer-side farmer comparison (side by side, up to 3)
7. Offers & negotiation (send, accept, reject, counter)
8. Basic messaging between matched farmer and buyer
9. Transaction tracking (contracted → in transit → inspected → completed)
10. Reviews/ratings after a completed transaction
11. Farmer/buyer analytics dashboards
12. Admin dashboard (user management, mandi data management, transaction monitoring)
13. Demo mandi data centered on Madhya Pradesh: Sehore, Bhopal, Indore, Ujjain, Dewas, Vidisha

## 3. Future Features (explicitly NOT in MVP — Phase 2+)
- Voice/IVR call-in flow (farmer calls a number, lists crop, gets matched) —
  demoed only as a keypad-based (DTMF) concept prototype for presentations;
  full natural speech recognition is a post-MVP stretch goal.
- Real payment gateway / escrow / UPI settlement
- SMS OTP / WhatsApp API integration
- Complex AI chatbot or conversational assistant
- Real-time Socket.IO / live negotiation counters
- Any paid/expensive third-party APIs
- Complex ML models (matching and revenue logic are deterministic formulas, not ML,
  for the MVP and for the foreseeable roadmap unless explicitly revisited)

## 4. Tech Stack & Constraints
- Frontend: React 19 + TypeScript + Vite + Tailwind CSS
- Backend: Node.js + Express + TypeScript, JWT auth
- Database: PostgreSQL via Prisma ORM, hosted on Supabase
- Maps: Leaflet + OpenStreetMap (free, not Google Maps)
- Build tool: an AI coding agent drives implementation from this
  context set (PRD, AGENTS, DESIGN, ARCHITECTURE, RULES, MEMORY, DECISIONS, TESTING)
- Constraint: builder is beginner/intermediate level — prioritize clarity and
  teaching over cleverness; see AGENTS.md for communication rules

## 5. Success Metrics & Validation (for SIH-style demo)
- End-to-end working flow: farmer lists crop → sees ranked net-revenue options →
  buyer posts requirement → gets matched farmer list → offer → accept → transaction
- Matching and net-revenue numbers must be *real*, computed from seeded data —
  not hardcoded display values
- Demo must survive a judge testing an edge case live (empty match, wrong input,
  rejected offer) without breaking
