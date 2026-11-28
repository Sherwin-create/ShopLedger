# ShopLedger

## Stack
- Node.js application using Express 4 and body-parser.
- Browser client uses HTML, CSS, and JavaScript under `public/`.
- Application data is stored in `data/db.json`; `lib/store.js` reads and writes it.

## Module map
- `routes/customers.js` — customer listing and Khata settlement endpoints.
- `routes/orders.js` — order listing, retrieval, placement, and cancellation endpoints.
- `routes/products.js` — product and active coupon listing endpoints.
- `routes/reports.js` — dashboard, GST reconciliation, pricing preview, and admin export endpoints.
- `lib/coupons.js` — normalizes, validates, lists, and calculates coupon discounts from config.
- `lib/dates.js` — returns dates and normalizes date keys and fiscal years.
- `lib/inventory.js` — finds products, checks sellable stock, reserves/releases quantities, and summarizes inventory.
- `lib/invoice.js` — computes invoice figures and renders printable HTML.
- `lib/ledger.js` — lists customers, charges/reverses Khata orders, and records settlements.
- `lib/orders.js` — adds, finds, cancels, and filters orders.
- `lib/pricing.js` — calculates order subtotal, discount, line tax, and totals.
- `lib/reports.js` — computes dashboard summaries and compares invoice figures with stored order totals.
- `lib/store.js` — reads/writes the JSON database and appends audit entries.
- `lib/tax.js` — resolves item GST rates from item data or configured HSN slabs and splits CGST/SGST.

## Commands
- Start the app: `node server.js` (also available as `npm start`).
- Run tests: `node --test` (Node's built-in test runner; no test files are currently present).

## Rules
1. Write characterization tests before changing behaviour.
2. Change only the module(s) the ticket is about.
3. Tests never read or write `data/db.json`; use in-memory data.
4. Add no dependencies.
5. Make the smallest fix that works.

## Current ticket
- Invoice total and GST breakdown do not match what the customer was billed.
- Allowed files: `lib/invoice.js`; `lib/tax.js` only if truly needed.
