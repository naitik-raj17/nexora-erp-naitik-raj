# Changelog

All notable changes to this project are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and versions follow [Semantic Versioning](https://semver.org/). From Day 8 the entries are generated from Conventional Commit messages at each milestone release.

## [Unreleased]

## [1.0.0] — M4 final release (documentation phase)

### Added

- Final project report (`docs/reports/final-report.md` and PDF).
- User manual with screenshots of every screen, by role (`docs/user-manual.md` and PDF).
- Final presentation (`docs/Nexora-ERP-Final-Presentation.pptx`).
- API documentation (`docs/api.md`): HTTP endpoints, Server Actions, roles and errors.
- PDF of the testing report.
- README updated for the release; phase reviews completed.

## [0.3.0] — M3 tested build (testing phase)

### Added

- Playwright end-to-end suite (`pnpm test:e2e`): sign-in and role redirects, procure-to-stock with a partial receipt, over-receipt and over-issue blocked, 768 px layout and labelled controls, security headers. Runs against a freshly seeded `nexora_e2e` database and in CI.
- Integration tests for categories, warehouses and vendors (FR-05, FR-06).
- Coverage reporting with `@vitest/coverage-v8`: 93.6% of lines in `src/server`.
- Testing report: `docs/reports/testing-report.md`.

### Fixed

- New PO form and dashboard no longer scroll sideways at 768 px (NFR-06).
- Responses now send `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` and `Permissions-Policy` headers.
- Prisma transactions allow 20 s, so receipts and the seed do not time out against a cold Neon database.

## [0.2.0] — M2 integrated build (Day 14)

### Added — Day 14 (dashboard and reports)

- Dashboard with live counts (pending approvals, open POs, low-stock items, goods received this week), the pending-approvals list with one-click Approve for Managers and Admins, the five lowest stock items and recent goods receipts (FR-13).
- Low-stock report: active products whose total on hand across all warehouses is at or below their reorder level, most short first. A reorder level of 0 means "not tracked" (FR-14).
- CSV export of stock levels, the PO list and the low-stock report, using the page's filters. Formula-like text is neutralised and exports are capped at 10,000 rows (FR-17).
- Seed: 100 purchase orders in every status. Received ones go through the receipt service, so stock and the ledger stay consistent.
- Tests: low-stock rules, dashboard counts, export filters and CSV encoding.

### Added — Day 13 (goods receipts, audit log)

- Goods receipts against approved POs, in full or in part, in one transaction that raises stock and sets the PO to Partially received or Received; the database blocks over-receipt (FR-12).
- Audit log viewer for Admin and Manager (FR-15).

### Added — Day 12 (purchase orders)

- Purchase orders: create, edit and list with status and vendor filters (FR-10); submit, approve and reject with a reason, never approving your own PO (FR-11); cancel before anything is received (FR-16).

## [0.1.0] — M1 working prototype (Day 11)

### Added — Day 11 (stock)

- Stock levels per product and warehouse with search and warehouse filter (FR-07).
- Stock issue (any role) and stock adjustment (Admin and Manager, audited) with a required reason (FR-08). One conditional `UPDATE` changes stock, so stock never goes below zero, even under concurrent issues.
- Product movement ledger, newest first, filterable by warehouse and date range (FR-09). Product page shows on hand per warehouse and flags low stock.
- Seed: opening balances recorded as adjustments, so the ledger explains every stock level.
- Tests: concurrent issues cannot oversell; `on_hand` equals the sum of movements.

### Added — Day 10 (master data)

- Products: list with search by SKU or name, category filter and 25-row pages; create and edit; read-only view for Staff (FR-04).
- Categories and warehouses (FR-05) and vendors (FR-06): list, search, create, edit, active flag.
- Admin and Manager create and edit; Staff can only read (permission matrix). Unique SKU, warehouse code and category name give friendly errors.
- Seed data: 8 categories, 3 warehouses, 20 vendors, 200 products.

### Added — Day 9 (sign-in, roles, users)

- Email and password sign-in and sign-out; bcrypt (cost 12) and an 8-hour encrypted iron-session cookie holding only the user ID. Five attempts per minute per email (FR-01, NFR-01).
- `getCurrentUser` reloads the user on every request, so deactivated users are signed out at once. `requireRole` guards every service function; `requirePageRole` guards pages (FR-03).
- Users list with search and pagination, create and edit forms, deactivate and reactivate; Admins cannot demote or deactivate themselves (FR-02).
- Seed script with one demo user per role.
- Integration tests run against a separate `nexora_test` database.

### Added — Day 8 (app shell and database)

- Next.js 16 app (App Router, React 19, TypeScript strict) with Tailwind CSS 4 and shadcn/ui.
- App shell: sidebar navigation filtered by role, header, placeholder dashboard, `/api/health`.
- Prisma schema for the 12 tables and 5 enums in `docs/erd.md`; first migration with the check constraints from rule D8.
- Vitest set up with a first unit test. CI now runs format, lint, type check, migrations, tests and build against PostgreSQL 17, on `main` and `develop`.

### Changed — proposal Revision 1 (Day 5, 20 Nov 2026)

- Timeline replaced with Nexora's official 21-day schedule: six phases, milestones on Days 11, 14, 18 and 21.
- Scope reduced to a procure-to-stock MVP (Core, Inventory, Procurement, Dashboard). Finance and HR moved to future phases.
- Stack simplified to one Next.js app with PostgreSQL through Prisma (ADR 0004). Fixed roles and session-cookie authentication (ADR 0005).
- Database redesigned from 29 to 12 tables. Eleven design concerns resolved (see `docs/erd.md`).
- Diagrams and wireframes redrawn for the new scope. A goods receipt wireframe was added.
- Repository simplified to a single package: Turborepo, workspaces, `apps/` and `packages/` removed. Docker Compose now runs PostgreSQL only. CI targets `main`.

### Added — first submission (Day 4, 19 Nov 2026)

- Project proposal and system design document (PDF and Markdown).
- Architecture overview, ERD, architecture decision records and wireframes in `docs/`.
- Monorepo tooling: pnpm workspaces, Turborepo, shared ESLint, TypeScript and Prettier presets.
- Commit and code-quality hooks: Husky, lint-staged, Commitlint.
- Docker Compose services for local development: PostgreSQL 17, Redis 7, MinIO, Mailpit.
- GitHub Actions CI, CodeQL scanning, Dependabot, CODEOWNERS, PR and issue templates.
