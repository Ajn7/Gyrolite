# Coverage and acceptance evidence

The editor browser tests and the disposable PostgreSQL test are executable evidence. The database test uses fixture identities, processes payment replay, supplies an artwork-ready job state and reads the shipment back as the customer. The worker test also renders both PNGs with the bundled font and parses the generated PDF using fixture storage. Hosted providers, the full Docker-backed browser purchase, real-device touch and a physical print were unverified in the implementation environment.

| ID | Status | Route or source | Implemented behaviour | Remaining acceptance check |
|---|---|---|---|---|
| A.01 | Partial | Customer home, /about, /contact, /faq | Existing animated hero and new public information routes | Seller contact, promotions, accessibility and performance review |
| A.02 | Partial | /account, /auth/callback, packages/contracts/server.ts | Email verification, login, Google, recovery and logout via Supabase | Local email link and hosted OAuth callback tests |
| A.03 | Partial | /account, /designs | Profile, addresses, consent, cart, selected draft import and versioned designs | Two-browser account persistence and conflict recovery |
| A.04 | Partial | /configurator; tests/browser/editor.spec.ts | Real Edge test reopened and re-saved two rotated artwork faces, colour, size and old sleeve data. Mobile test protected unreadable storage | Calibration, pixel comparisons, print sample and touch gestures |
| A.05 | Partial | /account; change_cart | Quantity, frozen revisions, line editing and preflight | Full cart UI through a running stack |
| A.06 | Partial | checkout_quote, create_order_and_reserve_coupon | Server totals, address snapshots, expiring quote, replay guard | Concurrent checkouts against PostgREST |
| A.07 | Partial | customer-api, payment-webhook | Local success/failure and test gateway order creation, signed webhook and deduplication | Provider sandbox settlement and outage reconciliation |
| A.08 | Partial | workers/artwork, asset-access | Transactional numbering, PDF creation and private download path | End-to-end PDF retrieval and seller acceptance |
| A.09 | Partial | private.calculate_quote, manage_coupon | Percentage discount, minimum, cap, dates and locked capacity | Complete coupon policies, abandonment and concurrency tests |
| A.10 | Partial | /account; tests/commerce.test.mjs | Order snapshots, payment attempts, timeline and pagination | Cross-browser recovery and immutable-file comparisons |
| A.11 | Partial | dispatch_order | Admin dispatch writes tracking to the customer's order. SQL test verifies this readback | Browser purchase and shipment scenario |
| A.12 | Partial | private.notifications, workers/artwork | Local sink for paid, invoice and dispatch messages with consent checks | Approved templates, provider delivery, resend acceptance and outage drill |
| B.01 | Partial | /login, /settings/security | Singleton administrator, MFA and session cutoff. SQL test covers revoked identity | Real Auth enrollment and password-change test |
| B.02 | Partial | /, admin_overview | Registered customer, paid, failed and fulfilment counts | Date-filtered dashboard reconciliation |
| B.03 | Partial | /orders, /orders/[id] | Orders, items, payment history, status changes and private files | Production-sized data and real file-access tests |
| B.04 | Partial | /transactions, public.payment_attempts | Attempt history per order and reference search | Sandbox failure-to-success reconciliation |
| B.05 | Partial | /coupons | Percentage and fixed coupons, global and per-customer limits | Fixed discounts and per-customer limit UI acceptance |
| B.06 | Partial | /orders/[id], dispatch_order | Validated courier data, version guard, audit and dispatch event | Browser verification of corrections, resends and delivery |
| B.07 | Partial | /reports, report_rows | UTC date ranges, typed report rows, CSV and XLSX | Spreadsheet opening and reconciliation across all four report kinds |

## Test entry points

- `npm test` runs the 19 product and garment tests and the PostgreSQL integration scenario.
- `npm run test:e2e` runs the editor regression checks in an isolated browser. The real-stack purchase test requires `GYROLITE_STACK_TEST=1` and fixture credentials.
- `npm run typecheck`, `npm run lint` and `npm run build` cover both independently built apps. Edge deployment and worker execution have separate runtime dependencies.
- `docs/local-development.md` covers the startup sequence, local fixture choices and recovery commands.

## Windows verification, 27 December 2026

- A fresh workspace install in a disposable directory completed with 732 packages and resolved Next.js 14.2.35.
- Both production builds completed. Both applications passed TypeScript. Next lint passed for both projects.
- All 19 original product and garment tests passed. The PostgreSQL integration scenario passed after applying every migration.
- Microsoft Edge ran six browser scenarios. Four passed: legacy two-face save and reopen, unreadable mobile archive preservation, unsaved size recovery, and worker-generated front/back PNGs plus a readable invoice PDF. The two real-stack cases were skipped: staging-file replay against private S3 and purchase through admin dispatch.
- The customer and admin homepages both returned HTTP 200 on ports 3000 and 3001. The Windows Docker engine pipe and Docker Desktop executable were unavailable. Homepage checks do not exercise account, file or payment services.
