# Dilan Bake House — Bakery Distribution & Management ERP

A complete, interactive frontend demonstration built for **Dilan Bake House** (Theppanawa, Kuruwita, Sri Lanka | +94 76 287 2760).

Developed by **Harsh Apex Digital Solutions**.

> **Trial version:** The system starts empty. Products, distributors, routes, shops and transactions are entered by the user and saved in that browser's `localStorage` only (no sync between devices). Use **Settings → Download backup / Restore backup** to keep or move data. Role switching is a preview, not authentication.

## Features (14 Functional Modules)

1. **Executive Dashboard** — Live KPIs, daily net sales vs. actual profit trend chart, distributor comparison, best-selling products, and recent invoices.
2. **Product Management** — Add, edit and delete products with optional photo, manual production costs, selling prices, retail prices, search/filter, own categories, and active/inactive toggle.
3. **Daily Production** — Batch entry automatically updating bakery stock and valuing batches using manual production costs.
4. **Distributor Management** — Add any number of distributors, with daily metrics and mobile van stock inspector.
5. **Routes & Shops** — Add routes and retail shops with credit limits and live outstanding balances.
6. **Morning Stock Loading** — Prevents loading above available bakery stock and generates printable loading notes.
7. **Shop Delivery & Billing** — Fast mobile-friendly billing grid with live discount resolution, van stock guard, cash/credit/bank/partial payment, and printable customer invoices (production costs hidden).
8. **Evening Returns** — Linked to original invoices with 5 return classifications (`unsold_reusable`, `damaged`, `expired`, `unsold_non_reusable`, `pending_inspection`). Separates customer invoice adjustments (effective selling price) from write-off losses (original manual production cost).
9. **Special Discount Management** — Product-wide and shop-specific override discounts (fixed LKR or %), date validity, enable/disable, double-discount prevention, and below-cost profit warnings.
10. **Payments & Credit** — Collect cash/bank transfer payments against invoices or outstanding balances with printable receipts.
11. **Daily Distributor Settlement** — Full quantity & cash reconciliation with duplicate settlement prevention and printable reports.
12. **Inventory Management** — Tracks stock by location (Bakery, each distributor van, Reusable Returned, Pending Inspection, Damaged/Expired), pending return reclassification, audit-logged manual adjustments.
13. **Reports & Analytics** — 15 reports including Profit & Loss, Sales, Purchase (kept separate from manual production cost to prevent double counting), Return Cost, Outstanding Payments, CSV export, and printable P&L.
14. **Settings & User Management** — Business profile, Sinhala/English language switching, Light/Dark mode, printer format presets (A4 / 80mm / 58mm), role preview, JSON backup export, and Reset Demo Data.

## Local Development

```bash
npm install
npm run dev
```

## Run Automated Accounting Tests

```bash
npx vitest run
```

## Production Build

```bash
npm run build
```

## Free Static Deployment

### Cloudflare Pages
1. Push this folder to GitHub or upload the `dist/` folder directly in **Cloudflare Pages → Create a project**.
2. Build command: `npm run build`
3. Build output directory: `dist`

### Vercel
1. Run `npx vercel` or import the repository in Vercel.
2. Framework preset: **Vite**
3. Build command: `npm run build`, Output directory: `dist`

## Premium demo update

- Responsive warm-toned workspace with grouped/collapsible desktop navigation and mobile drawer and bottom navigation.
- Motion-enhanced dashboard, page and product transitions, reduced-motion support, accessible controls, and keyboard navigation.
- Module-level lazy loading, ready for Vercel and Cloudflare Pages static deployment.
- The dashboard date presets use the fixed demo day (29 December 2026) and match the selected 1-, 7- or 30-day demo period.
- Existing ERP data, accounting functions, print formats and local storage keys remain unchanged.

`npm run typecheck`, `npm test`, and `npm run build` verify the TypeScript, accounting tests, and production bundle.
