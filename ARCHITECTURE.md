# ARCHITECTURE.md — System Structure for Kisan Link

## High-level layers (C4 Container level)
1. **Client tier**: Farmer App (React/PWA), Buyer App (React/PWA), Public Portal
   (market map, discovery, no login required)
2. **API gateway**: single entry point — JWT auth, rate limiting, CORS
3. **Core application services** (grouped, not necessarily separate deployables
   for MVP — logical separation matters more than physical microservices at
   this stage):
   - **Matching Engine** — multi-attribute compatibility score between buyer
     requirements and farmer listings
   - **Revenue Engine** — net revenue after transport cost; ranks selling
     channels
   - **Negotiation Service** — offer/counter-offer state transitions
   - **Geo & Spatial Service** — distance/routing between farmer and buyer
   - **Trust & Reputation Service** — ratings, reliability score
   - **Escrow Settlement Service** — stubbed/mocked for MVP; see PRD.md §3,
     do not build real payment integration yet
4. **Data tier**: PostgreSQL + PostGIS (structured data, geo queries),
   Redis (sessions, cached match results) — Redis is optional for MVP if
   time-constrained; add only if caching becomes a real bottleneck
5. **External integrations** (mocked/deferred for MVP unless noted):
   - Mandi price feed (Agmarknet via data.gov.in API) — this one is real/free
     and can be integrated for MVP if time allows, used for seeding realistic
     demo data
   - Escrow/UPI gateway — deferred (see PRD.md §3)
   - SMS alerts — deferred (see PRD.md §3)
   - Maps/routing (OSRM/OpenStreetMap) — real, free, use for MVP

## Core algorithms (implement as plain deterministic formulas, not ML)

### Net Farmer Revenue
```
Net Revenue = (P_spot × Q) − C_transport − C_handling

where:
  P_spot = offered price per quintal
  Q = quantity (quintals)
  C_transport =
    0                                          if buyer pickup
    Base Freight + (Rate/km × Distance) × ceil(Q / Vehicle Capacity)   if farmer delivery
```

### Buyer–Farmer Match Score (weighted sum, weights sum to 1.0)
| Factor | Weight | Metric |
|---|---|---|
| Price competitiveness | 0.25 | delta between farmer ask vs buyer budget |
| Distance & proximity | 0.20 | normalized inverse decay of road distance |
| Quantity fulfillment | 0.20 | min(100, (Q_available / Q_required) × 100) |
| Quality & grade match | 0.15 | strict grade matrix match |
| Pickup/delivery alignment | 0.10 | mutual preference match |
| Historical reliability | 0.10 | past completion rate & ratings |

## Domain data model (entities — see full ERD if available)
`USER` → extends as `FARMER_PROFILE` or `BUYER_PROFILE`
`FARMER_PROFILE` → produces `CROP_LISTING`
`BUYER_PROFILE` → posts `REQUIREMENT`
`CROP_LISTING` + `REQUIREMENT` → generate `OFFER`
`OFFER` → converts into `TRANSACTION`
`TRANSACTION` → secured by `ESCROW_RECORD` (stubbed for MVP), tracks `ORDER_TIMELINE`

Key fields:
- `USER`: id, phone, role (farmer/buyer/mandi), location, lat/lng, verified, rating
- `CROP_LISTING`: crop_name, variety, grade, quantity_quintals, asking_price_per_q,
  pickup_terms, harvest_date, status
- `REQUIREMENT`: crop_name, min_quantity, target_grade, max_budget_per_q,
  max_distance_km, preferred_logistics, valid_till
- `OFFER`: offered_price_per_q, quantity, transport_cost, net_total, status
- `TRANSACTION`: total_amount, delivery_mode, payment_status, fulfillment_status

## API pattern
RESTful JSON over HTTPS for CRUD. JWT stateless auth. Role-based access control
(Farmer, Buyer, Mandi Trader/Admin — 3 real roles, do not design for more).

## Folder structure (suggested — adjust as the codebase grows, but keep this
separation)
```
/frontend
  /src/pages/farmer
  /src/pages/buyer
  /src/pages/public
  /src/components  (shared, atomic)
  /src/lib         (API client, formatting helpers)
/backend
  /src/routes
  /src/services    (matching-engine, revenue-engine, negotiation, etc.)
  /src/db          (Prisma schema, migrations)
  /src/middleware  (auth, rate-limit)
```
