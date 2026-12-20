# TESTING.md — Quality Checks for Kisan Link

## Priority order (given limited time, test in this order)
1. Core formulas (highest priority — this is the product's USP, bugs here
   are bugs in the pitch itself)
2. Auth & role-based access
3. CRUD endpoints (listings, requirements, offers)
4. Frontend integration with real API (post mock-data cutover)
5. Everything else, as time allows

## Unit tests (backend) — do these first, they're cheap and high-value
- **Net Revenue formula**: test buyer-pickup case (zero transport cost),
  farmer-delivery case (with distance/freight math), edge cases (zero
  quantity, quantity exactly at vehicle capacity boundary)
- **Match Score formula**: test that weights sum to 1.0, test each factor
  independently with known inputs/expected outputs, test a full weighted
  example against a hand-calculated expected score
- Suggested framework: Jest (works naturally with the TypeScript backend,
  minimal setup, appropriate for the builder's experience level)

## Integration tests (API level)
- Auth: signup/login for both farmer and buyer roles, invalid credentials,
  token expiry
- Listings: create/read/update crop listing, ensure a farmer can't edit
  another farmer's listing
- Requirements: same pattern for buyer requirements
- Offers: create offer, accept/reject/counter transitions — verify invalid
  state transitions are rejected (e.g. accepting an already-rejected offer)

## Manual QA checklist (run before any demo)
- [ ] Farmer can list a crop and see it appear in "My Crops"
- [ ] Best Place to Sell shows a ranked, non-trivial list (not just one
      obvious answer — seed data should make the comparison meaningful)
- [ ] Buyer can post a requirement and see matched farmers
- [ ] Buyer can compare up to 3 farmers side by side
- [ ] Offer → accept flow completes end to end
- [ ] Rejected/countered offer flow does not break the UI
- [ ] Empty states are handled gracefully (no matches found, no offers yet)
      — do not let the UI show a blank screen or raw error
- [ ] Test with at least one deliberately wrong/edge-case input per form
      (negative quantity, empty required field, unrealistic price) before
      showing it to anyone external

## What's explicitly out of scope for testing right now
- No load/performance testing — not relevant at MVP/demo scale
- No automated E2E browser testing (Cypress/Playwright) unless time allows
  after the manual QA checklist is solid — manual testing is more time-
  efficient for a solo beginner/intermediate builder under deadline pressure
- No testing of Phase 2 features (escrow, SMS, voice/IVR) since they are
  not part of the MVP build (see PRD.md §3)
