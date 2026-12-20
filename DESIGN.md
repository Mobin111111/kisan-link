# DESIGN.md — UI System for Kisan Link

## Source of truth
A **15-screen master UI reference image** is the single visual source of truth
for the whole app. It supersedes any earlier partial buyer-flow-only spec.
When building a screen, match that reference before inventing new patterns.
A **44-route website spec** defines the full route structure (Home, role
selection, Farmer flow, Buyer flow, Market Map).

## Framework & styling
- React 19 + TypeScript + Vite
- Tailwind CSS with a custom brand palette: `agri-50` through `agri-950`
  (green-based agricultural theme, not default Tailwind greens — define this
  scale explicitly in tailwind.config)
- Component architecture: atomic, reusable widgets — Navbar, BottomTabBar,
  MatchScoreRing, interactive SVG market maps
- Custom badge components: `badge-verified`, `badge-best-match` — used
  consistently wherever trust/ranking signals appear (farmer profiles, match
  results, buyer comparison)
- Micro-animations for state changes (match found, offer accepted) — keep
  subtle, not decorative-heavy; this is a utility marketplace, not a game

## Route structure (high level — 44 routes total, see full spec for detail)
- **Public**: `/`, `/get-started`, `/market-map`
- **Farmer flow**: `/farmer` (dashboard), `/farmer/crops`, `/farmer/add-crop`,
  `/farmer/best-place-to-sell`, `/farmer/offers`, `/farmer/buyer/:id`,
  `/farmer/transaction`, `/farmer/profile`
- **Buyer flow**: `/buyer` (dashboard), `/buyer/requirement`,
  `/buyer/matching-farmers`, `/buyer/compare`, `/buyer/farmer/:id`,
  `/buyer/transactions`, `/buyer/profile`

## Header rules (per role — do not use one generic header for all)
- **Public/logged-out**: Logo, Market Map, How it works, Login, Sign up (CTA),
  language toggle
- **Farmer (logged in)**: Logo, Dashboard, My Crops/Add Crop,
  Best Place to Sell (dedicated nav item — it's the core USP, don't bury it),
  Offers (with notification badge), Profile menu
- **Buyer (logged in)**: Logo, Dashboard, Post Requirement, Matched Farmers,
  Compare, Transactions, Profile menu
- Max 4–5 nav items per role. This is a focused transactional marketplace —
  do not add mega-menus or content-site-style navigation (that pattern belongs
  to content/lead-gen sites, not a two-sided marketplace).

## Responsive behavior
Mobile-first. Target users may primarily access via phone. Use responsive
breakpoints consistent with Tailwind defaults unless the 15-screen reference
shows a specific tablet/desktop layout that requires a custom breakpoint.

## Visual style notes
- Flat, minimal — no heavy gradients/shadows/3D effects
- Color-code by role/category where it aids scanning (e.g. farmer-side vs
  buyer-side elements), but don't over-color; this is a utility app
- No real brand/company logos anywhere in the UI (no payment provider logos,
  no map provider logos) unless a real, licensed integration requires it
