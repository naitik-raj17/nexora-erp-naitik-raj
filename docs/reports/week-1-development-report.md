# Nexora ERP — First-Week Development Report

|                      |                                                                                                        |
| -------------------- | ------------------------------------------------------------------------------------------------------ |
| **Intern**           | Naitik Raj · Application ID NXT-2026-01184                                                             |
| **Project**          | Nexora ERP, procure-to-stock (approved proposal, Revision 1)                                           |
| **Reporting period** | Day 8 to Day 14 (23 – 29 November 2026), status as of Day 16 (1 December 2026)                         |
| **Repository**       | [github.com/naitik-raj17/nexora-erp-naitik-raj](https://github.com/naitik-raj17/nexora-erp-naitik-raj) |

## 1. Summary

The core of the procure-to-stock application is built and working. It covers:

- sign-in and the three roles;
- master data;
- stock with a movement ledger;
- purchase orders with approval;
- goods receipts that update stock in one transaction;
- the audit log.

This covers **Day 8 to Day 13** of the approved plan and **12 of the 14 Must requirements**.

All automated checks pass on the latest code:

- 60 of 60 tests pass;
- the service layer has 84.9% line coverage, against a target of 70%;
- lint, type check, format check and the production build are clean.

**Not yet done:** Day 14 (dashboard figures, the low-stock report and CSV export) is still open and is addressed in the plan in section 8. All completed work is merged into `main` through pull requests #10 – #15, with CI passing on each.

| Item                            | Planned                                    | Status on Day 16                                                                                                        |
| ------------------------------- | ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| M1 · Working prototype (Day 11) | Sign-in, roles, master data, stock         | **Done**                                                                                                                |
| M2 · Integrated build (Day 14)  | POs, approval, receipts → stock, dashboard | **Mostly done.** POs, approval, receipts and the audit log work. The dashboard, low-stock report and CSV export remain. |
| Must requirements               | 14                                         | **12 done**, 2 open (FR-13 dashboard, FR-14 low-stock report)                                                           |
| Should requirements             | 3                                          | **2 done** (FR-15 audit log, FR-16 PO cancel), 1 open (FR-17 CSV export)                                                |
| Automated tests                 | Service layer ≥ 70% coverage               | **60 tests, 84.9%**                                                                                                     |

## 2. Completed work, day by day

| Day | Planned                                                                                         | Delivered                                                                                                                                                                                                                                                                                                                                                             | Branch / PR                               |
| --- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| 8   | Next.js app, app shell, Prisma schema for 12 tables, first migration with check constraints, CI | Next.js 16 app with Tailwind CSS and shadcn/ui components and a role-aware app shell. Prisma schema for all 12 tables and 5 enums. First migration with 10 check constraints (positive quantities, non-negative stock, no self-approval, required reasons). Health-check endpoint. Full CI: format, lint, type check, migrations against PostgreSQL 17, tests, build. | `feature/day-8-app-shell` · PR #10        |
| 9   | Sign-in, session, role guard, users, seed                                                       | Email and password sign-in with bcrypt hashing and an encrypted httpOnly session cookie. Sign-in rate-limited to 5 attempts per minute. `requireRole` guard used in every service function. User management (create, edit, deactivate) for Admins. Seed with 3 demo users, 8 categories, 3 warehouses, 20 vendors, 200 products, opening stock and 16 POs.            | `feature/day-9-auth-users` · PR #11       |
| 10  | Products, categories, warehouses, vendors                                                       | List, search, pagination (25 rows) and forms for all four. SKUs stored in upper case and unique. Records are deactivated, never deleted.                                                                                                                                                                                                                              | `feature/day-10-master-data` · PR #12     |
| 11  | Stock levels, issue and adjustment, ledger                                                      | Stock levels per product and warehouse. Stock issue (Staff) and adjustment (Manager and Admin) with a reason. A single conditional update makes stock below zero impossible. Movement history per product with warehouse and date filters. **M1 reached.**                                                                                                            | `feature/day-11-stock` · PR #13           |
| 12  | PO form, submit, approve, reject, cancel                                                        | PO form with lines and a live total. Draft → submitted → approved, or rejected with a reason. Self-approval blocked in the service and in the database. Cancellation rules by role. Status, number and vendor filters.                                                                                                                                                | `feature/day-12-purchase-orders` · PR #14 |
| 13  | Goods receipts, audit log                                                                       | Full and partial goods receipts. One transaction locks the PO lines, checks for over-receipt, writes receipt lines, stock movements and stock levels, updates the PO status and writes the audit log. A database trigger also blocks over-receipt. Audit log page with filters.                                                                                       | `feature/day-12-purchase-orders` · PR #14 |
| 14  | Dashboard KPIs, low-stock report, CSV export, full seed                                         | **Not done yet.** The dashboard page and its cards exist, but the figures are placeholders.                                                                                                                                                                                                                                                                           | —                                         |

## 3. Requirement status

| ID    | Requirement                                               | Priority | Status                                         | Evidence                                                   |
| ----- | --------------------------------------------------------- | -------- | ---------------------------------------------- | ---------------------------------------------------------- |
| FR-01 | Sign-in and sign-out; deactivated users blocked           | Must     | ✅ Done                                        | `tests/integration/auth-users.test.ts`                     |
| FR-02 | Admin manages users and roles                             | Must     | ✅ Done                                        | `auth-users.test.ts`                                       |
| FR-03 | Server-side role checks; UI hides what the role cannot do | Must     | ✅ Done                                        | `roles.test.ts`, `nav.test.ts`, `master-data.test.ts`      |
| FR-04 | Products with search and pagination                       | Must     | ✅ Done                                        | `master-data.test.ts`                                      |
| FR-05 | Warehouses and categories                                 | Must     | ✅ Done                                        | `master-data.test.ts`                                      |
| FR-06 | Vendors                                                   | Must     | ✅ Done                                        | `master-data.test.ts`                                      |
| FR-07 | Stock on hand per warehouse                               | Must     | ✅ Done                                        | `stock.test.ts`                                            |
| FR-08 | Stock issue and adjustment; never below zero              | Must     | ✅ Done                                        | `stock.test.ts`, including a concurrency test              |
| FR-09 | Movement history with filters                             | Must     | ✅ Done                                        | `stock.test.ts`                                            |
| FR-10 | Create, edit and submit POs                               | Must     | ✅ Done                                        | `purchase-orders.test.ts`                                  |
| FR-11 | Approve or reject; no self-approval                       | Must     | ✅ Done                                        | `purchase-orders.test.ts`, including a database-level test |
| FR-12 | Full and partial goods receipts raise stock               | Must     | ✅ Done                                        | `receipts.test.ts`, including a concurrency test           |
| FR-13 | Dashboard KPIs and lists                                  | Must     | 🟡 In progress                                 | Page and layout done; figures pending                      |
| FR-14 | Low-stock report                                          | Must     | ⬜ Open                                        | —                                                          |
| FR-15 | Audit log                                                 | Should   | ✅ Done                                        | `receipts.test.ts` (audit log section)                     |
| FR-16 | Cancel a PO with nothing received                         | Should   | ✅ Done                                        | `purchase-orders.test.ts`                                  |
| FR-17 | CSV export                                                | Should   | ⬜ Open                                        | —                                                          |
| FR-18 | Stock transfer between warehouses                         | Could    | ⬜ Not planned unless time allows (cut line 1) | —                                                          |

## 4. Development activities

### 4.1 Architecture as built

The application follows the approved design: one Next.js application, a service layer in `src/server/` holding every business rule, and PostgreSQL through Prisma.

| Area                     | Files                                         | Notes                                                                            |
| ------------------------ | --------------------------------------------- | -------------------------------------------------------------------------------- |
| Pages and Server Actions | `src/app/(app)/*`, `src/app/(auth)/sign-in`   | 28 pages. Each action validates input with Zod, then calls one service function. |
| Service layer            | `src/server/core`, `inventory`, `procurement` | Role checks, business rules, and one transaction per operation                   |
| Validation               | `src/lib/schemas/*`                           | Shared Zod schemas give server-side validation and inline form errors            |
| Database                 | `prisma/schema.prisma`, 2 migrations          | 12 tables, 5 enums, 10 check constraints, 1 trigger                              |
| Tests                    | `tests/unit`, `tests/integration`             | Run against a separate test database that is created automatically               |

The code is about 6,400 lines of TypeScript and SQL across 113 files in `src/`, `prisma/` and `tests/`.

### 4.2 Database rules implemented

Each rule from section 8 of the proposal is enforced in code and, where possible, in the database as well:

- **No negative stock (D7).** The stock update is a single conditional `UPDATE`, backed by `CHECK (on_hand >= 0)`. It is tested with two concurrent issues.
- **No over-receipt (D5).** The receipt service locks the PO lines. A second safeguard was added beyond the proposal: the database trigger `grn_lines_no_over_receipt` rejects any receipt line that would take a PO line above its ordered quantity, even if application code is bypassed. It is tested with two concurrent receipts.
- **No self-approval.** The service checks it, and `CHECK (approved_by_id <> created_by_id)` enforces it in the database. Both are tested.
- **Append-only ledger.** Movements are only ever inserted. Corrections are new adjustments.
- **Calculated, not stored.** PO totals and received quantities are derived from the line tables.

### 4.3 Testing

| Check                      | Command                               | Result (1 Dec 2026)                                                                                                        |
| -------------------------- | ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Format                     | `pnpm format:check`                   | ✅ Pass                                                                                                                    |
| Lint                       | `pnpm lint`                           | ✅ Pass, no warnings                                                                                                       |
| Type check                 | `pnpm typecheck`                      | ✅ Pass (strict mode)                                                                                                      |
| Migrations                 | `pnpm db:deploy`                      | ✅ 2 migrations applied                                                                                                    |
| Unit and integration tests | `pnpm test`                           | ✅ **60 / 60 pass** in 9 files (7.5 s)                                                                                     |
| Service-layer coverage     | `vitest --coverage` on `src/server`   | ✅ **84.9% lines**, 84.2% branches, 83.6% functions                                                                        |
| Production build           | `pnpm build`                          | ✅ Pass                                                                                                                    |
| CI on GitHub               | GitHub Actions, PostgreSQL 17 service | ✅ Green on PRs #10 – #13 (Days 8 – 11). The Day 12 – 13 branch has no PR yet; it was checked locally with the same steps. |

Coverage by module: procurement 93.2%, core 81.8%, inventory 76.7%. The least-covered files are simple CRUD services: categories 42.9%, warehouses 40.0%, vendors 70.6%. Tests for these are scheduled in the testing phase.

## 5. Screenshots

Taken on 1 December 2026 from a local production build with the seed data.

### Purchase orders list (Staff)

![Purchase orders](../images/screens/02-purchase-orders.png)

### New purchase order form

![New PO form](../images/screens/06-new-po-form.png)

### Submitted PO, Manager view with Approve, Reject and Cancel

![PO awaiting approval](../images/screens/05-po-submitted-approval.png)

### Recording a goods receipt

![Goods receipt form](../images/screens/04-goods-receipt.png)

### PO after receipt: lines, receipt reference and history

![PO received](../images/screens/03-po-detail-received.png)

### Stock levels per warehouse

![Stock levels](../images/screens/07-stock-levels.png)

### Stock issue form

![Stock issue](../images/screens/09-stock-issue.png)

### Product movement history

![Movement history](../images/screens/08-product-ledger.png)

### Audit log (Manager)

![Audit log](../images/screens/13-audit-log.png)

### User management (Admin only)

![Users](../images/screens/12-users.png)

### Role-based menu: Staff see no Categories, Audit log or Users

![Staff menu](../images/screens/14-staff-menu.png)

The remaining screens (sign-in, products and vendors) are in `docs/images/screens/`.

## 6. Challenges and how they were solved

| Challenge                                                                        | Solution                                                                                                                                 |
| -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Approval arrived after Day 8 had started, so development began late              | Days 8 to 13 were completed in a compressed period. The Day 14 items are carried into the testing phase (see section 8).                 |
| Two people receiving goods for the same PO at the same moment could over-receive | Row locking in the service, plus a database trigger as a second guard. Proven with a concurrent test.                                    |
| Two simultaneous stock issues could take stock below zero                        | A single conditional `UPDATE ... WHERE on_hand + delta >= 0` instead of read-then-write. Proven with a concurrent test.                  |
| Two managers approving the same PO at once                                       | The status change is conditional on the current status, so the second approval gets a clear error. Tested.                               |
| Integration tests must not touch development data                                | Tests use a separate `nexora_test` database, created and migrated automatically before each run                                          |
| Next.js 16 changed several conventions from earlier versions                     | Followed the documentation bundled with the installed version, and kept the business logic out of Next.js so it can be tested without it |

## 7. Changes from the approved proposal

No changes to scope. Two small technical additions, both strengthening the approved design:

- **Database trigger for over-receipt.** The proposal planned row locking only. The trigger adds a database-level guarantee.
- **CI runs on every pull request**, including stacked feature branches, so each day's work was checked before the next day started.

## 8. Current status and plan for the rest of the internship

**Current status (Day 16):** M1 is complete. M2 is about 85% complete, with the dashboard figures, low-stock report and CSV export remaining. The project is about two days behind the schedule. All completed work is merged into `main` (pull requests #10 – #15).

| Day     | Date      | Plan                                                                                                                                                                         |
| ------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 16      | Tue 1 Dec | Tag `v0.1.0` (M1). Dashboard figures (FR-13) and low-stock report (FR-14).                                                                                                   |
| 17      | Wed 2 Dec | CSV export (FR-17); tag `v0.2.0` (M2). Playwright end-to-end tests for sign-in, procure-to-stock with a partial receipt, and blocked stock issue. Deploy to Vercel and Neon. |
| 18      | Thu 3 Dec | Test cases and results, remaining unit tests (categories, warehouses, vendors), bug fixes, testing report. Tag `v0.3.0` (M3).                                                |
| 19 – 21 | 4 – 6 Dec | Final report, user manual, presentation; `v1.0.0` and final submission, as planned                                                                                           |

Per the approved cut lines, FR-18 (stock transfers) will not be built. If time runs short, FR-17 (CSV export) is the next item to drop. The testing and documentation days will not be shortened.
