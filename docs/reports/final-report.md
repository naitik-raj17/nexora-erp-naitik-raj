# Nexora ERP — Final Project Report

|                |                                                                                                        |
| -------------- | ------------------------------------------------------------------------------------------------------ |
| **Intern**     | Naitik Raj · Application ID NXT-2026-01184                                                             |
| **Programme**  | Nexora Technologies 21-Day Fullstack Development Internship (individual project)                       |
| **Project**    | Nexora ERP, procure-to-stock (approved proposal, Revision 1)                                           |
| **Release**    | `v1.0.0` (milestone M4)                                                                                |
| **Live demo**  | [nexora-erp-alpha-virid.vercel.app](https://nexora-erp-alpha-virid.vercel.app)                         |
| **Repository** | [github.com/naitik-raj17/nexora-erp-naitik-raj](https://github.com/naitik-raj17/nexora-erp-naitik-raj) |

## 1. Executive summary

Nexora ERP is a web application that runs the **procure-to-stock** cycle for a small business. Staff raise purchase orders, managers approve them, goods receipts raise stock in the right warehouse in one transaction, and a dashboard shows what needs attention.

Everything promised in the approved proposal was delivered:

- **All 14 Must requirements** and **all 3 Should requirements** that were planned are built and tested. The one Could item (stock transfers, FR-18) was dropped at the agreed cut line.
- **91 automated tests pass:** 80 unit and integration tests against a real PostgreSQL database and 11 browser end-to-end tests, including the full procure-to-stock flow with a partial receipt.
- **93.6% line coverage** of the service layer, against a target of 70%.
- List pages on the live demo load in **under 1.2 seconds**, against a target of 2 seconds.
- The core business rules (no negative stock, no over-receipt, no self-approval) are enforced **both in the code and in the database**, and are proven under concurrent use.

The project finished later than the 21-day calendar (see section 8), but no scope was cut beyond the cut lines agreed in the proposal, and the testing and documentation phases were not shortened.

## 2. Problem and objectives

Small businesses that buy and stock goods usually track purchase orders in spreadsheets or email and stock in a separate sheet. Nobody can say with confidence what has been ordered, what has arrived or what is about to run out. Spending is approved informally, and stock figures drift because receipts are typed in twice.

| Objective (proposal §1)                                              | Delivered                                                                                 |
| -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| 1. Role-based access for Admin, Manager and Staff                    | ✅ Three fixed roles, checked on the server in every page and action                      |
| 2. One source of truth for products, warehouses and vendors          | ✅ Master data with search, pagination and deactivation instead of deletion               |
| 3. Purchase orders with a real approval step                         | ✅ Draft → Submitted → Approved, reject with reason, no self-approval (database-enforced) |
| 4. Goods receipts update stock automatically and correctly           | ✅ Full or partial receipts in one transaction, with a movement ledger                    |
| 5. A dashboard of pending approvals, open orders and low-stock items | ✅ Live KPIs, one-click approval, low-stock report and CSV export                         |

## 3. What was built

![procure-to-stock workflow](../images/procure-to-stock.png)

| Module                | Features                                                                                                                                         |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Core                  | Sign-in and sign-out, encrypted session cookie, rate-limited sign-in, user management, three roles, audit log                                    |
| Inventory             | Products (200 seeded), categories, warehouses, stock on hand per warehouse, stock issue and adjustment with reasons, append-only movement ledger |
| Procurement           | Vendors, purchase orders with lines and live totals, submit / approve / reject / cancel, full and partial goods receipts                         |
| Dashboard and reports | Four live KPIs, pending-approvals list with one-click approve, low-stock report, CSV export of stock levels, POs and the low-stock report        |

### Requirement status

| ID          | Requirement                                | Priority | Status                              |
| ----------- | ------------------------------------------ | -------- | ----------------------------------- |
| FR-01–FR-03 | Sign-in, user management, role checks      | Must     | ✅ Done, tested                     |
| FR-04–FR-06 | Products, categories, warehouses, vendors  | Must     | ✅ Done, tested                     |
| FR-07–FR-09 | Stock levels, issue and adjustment, ledger | Must     | ✅ Done, tested                     |
| FR-10–FR-12 | Purchase orders, approval, goods receipts  | Must     | ✅ Done, tested                     |
| FR-13–FR-14 | Dashboard, low-stock report                | Must     | ✅ Done, tested                     |
| FR-15       | Audit log                                  | Should   | ✅ Done, tested                     |
| FR-16       | Cancel a PO with nothing received          | Should   | ✅ Done, tested                     |
| FR-17       | CSV export                                 | Should   | ✅ Done, tested                     |
| FR-18       | Stock transfer between warehouses          | Could    | ✖ Not built (cut line 1, as agreed) |

Screens for every feature are in the [user manual](../user-manual.md).

## 4. Architecture and technology

![architecture](../images/architecture.png)

The design follows the approved proposal and its decision records ([ADR 0001–0005](../adr/README.md)): **one Next.js application** acting as a modular monolith, a **service layer** in `src/server/` holding every business rule, and **PostgreSQL** through Prisma.

| Layer           | Technology                                                        | Responsibility                                                                     |
| --------------- | ----------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Pages and forms | Next.js 16 (App Router), React, Tailwind, shadcn/ui               | Server-rendered pages; Server Actions validate input with Zod and call one service |
| Service layer   | TypeScript in `src/server/{core,inventory,procurement,reporting}` | Role checks, business rules, one database transaction per operation                |
| Validation      | Zod schemas in `src/lib/schemas`                                  | The same schema validates on the server and drives inline form errors              |
| Data            | Prisma 6, PostgreSQL 17                                           | 12 tables, 5 enums, 10 check constraints, 1 trigger                                |
| Hosting         | Vercel (app), Neon (database)                                     | Production deployment from `main`                                                  |
| Quality         | Vitest, Playwright, ESLint, Prettier, GitHub Actions              | Every pull request: format, lint, type check, migrations, tests, build, e2e        |

The application is about 5,500 lines of TypeScript in 103 files under `src/`.

### Business rules enforced twice

| Rule                      | In the service                                       | In the database                           | Proof                                |
| ------------------------- | ---------------------------------------------------- | ----------------------------------------- | ------------------------------------ |
| Stock never below zero    | Single conditional `UPDATE … WHERE on_hand + Δ ≥ 0`  | `CHECK (on_hand >= 0)`                    | Test: two concurrent issues          |
| No over-receipt           | PO lines locked inside the receipt transaction       | Trigger `grn_lines_no_over_receipt`       | Test: two concurrent receipts        |
| No self-approval          | Approver ≠ creator check                             | `CHECK (approved_by_id <> created_by_id)` | Test: service and direct SQL         |
| One decision per approval | Status change conditional on current status          | —                                         | Test: two managers approve at once   |
| Ledger is append-only     | Movements only inserted; corrections are adjustments | —                                         | Test: ledger after issue and receipt |

## 5. Development timeline

| Phase             | Planned days | Milestone   | Delivered                                                                  | Pull requests |
| ----------------- | ------------ | ----------- | -------------------------------------------------------------------------- | ------------- |
| 1 · Onboarding    | 1–3          | —           | Acknowledgement form                                                       | —             |
| 2 · Proposal      | 4–7          | —           | Proposal, Revision 1 after the first was not accepted; system design, ADRs | —             |
| 3 · Core features | 8–11         | M1 `v0.1.0` | App shell, schema, auth, users, master data, stock                         | #10 – #13     |
| 4 · Integration   | 12–14        | M2 `v0.2.0` | Purchase orders, approval, receipts, audit log, dashboard, reports, CSV    | #14, #22      |
| 5 · Testing       | 15–18        | M3 `v0.3.0` | E2E suite, extra integration tests, 3 defects fixed, testing report        | #23, #24      |
| 6 · Documentation | 19–21        | M4 `v1.0.0` | This report, user manual, presentation                                     | this release  |

Every change went through a feature branch and a pull request with CI passing, using Conventional Commits checked by commitlint.

## 6. Testing and quality

Full results are in the [testing report](testing-report.md).

| Measure                               | Target   | Result                          |
| ------------------------------------- | -------- | ------------------------------- |
| Must requirements passing their tests | 14 / 14  | ✅ 14 / 14                      |
| Unit and integration tests            | All pass | ✅ 80 / 80                      |
| Browser end-to-end tests              | All pass | ✅ 11 / 11                      |
| Service-layer line coverage           | ≥ 70%    | ✅ 93.6%                        |
| List page load on the live demo       | < 2 s    | ✅ 1.19 s worst, ~0.6 s typical |
| Works at 768 px, labelled controls    | Yes      | ✅ Yes, checked by an e2e test  |
| Defects found in testing              | —        | 4 found, 3 fixed, 1 open        |

The open defect (BUG-04) is operational, not in the code: the production database was only partly seeded (about 6 of 100 demo POs), most likely because a seed transaction hit Prisma's 5-second limit on a cold Neon database. The limit is now 20 seconds, and the seed resumes where it stopped, so re-running `pnpm db:seed` against production completes the demo data.

## 7. Challenges and how they were solved

| Challenge                                                               | Solution                                                                                                       |
| ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| First proposal planned 13 weeks and five modules; it was not accepted   | Revision 1 cut the scope to one end-to-end flow with MoSCoW priorities and explicit cut lines                  |
| Approval arrived after Day 8 had started                                | Days 8–13 were built in a compressed period; Day 14 moved into the testing window, without cutting testing     |
| Concurrent receipts, issues and approvals could corrupt stock or status | Row locks, conditional updates and database constraints; each case proven by a concurrent test                 |
| Tests must never touch real data                                        | Separate `nexora_test` and `nexora_e2e` databases, created automatically; the e2e reset refuses any other name |
| Slow first queries on the serverless database (Neon cold start)         | Longer transaction timeout; measured performance still under target                                            |
| Layout broke at tablet width once real data was loaded                  | Found by a new automated 768 px check; grids now shrink and tables scroll inside their cards                   |
| Next.js 16 changed several conventions                                  | Followed the documentation bundled with the installed version; kept business logic framework-free and testable |

## 8. Changes from the approved proposal and schedule

- **Scope:** unchanged. FR-18 (stock transfers) was dropped at cut line 1, as the proposal allowed.
- **Additions beyond the proposal:** a database trigger against over-receipt, basic security headers (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`), an automated 768 px layout test, and end-to-end tests in CI.
- **Schedule:** the official Day 21 was 6 December 2026. Because approval came late, M2 was completed on 16 December, and testing and documentation were completed on 26 December 2026. The testing and documentation phases kept their full scope.

## 9. What I learned

- **Plan against the real constraint first.** The first proposal failed because it ignored the 21-day schedule. Writing cut lines into the plan made later decisions easy.
- **Put the important rules in the database too.** Concurrency tests showed that application checks alone are not enough when two people act at the same moment.
- **Test with realistic data.** Both layout defects only appeared with the full seed (long vendor names, 100 POs), not with the small fixtures used during development.
- **Small pull requests with CI** made each day's work safe to build on and easy to review.

## 10. Future work

| Item                                                | Why                                                                 |
| --------------------------------------------------- | ------------------------------------------------------------------- |
| Stock transfers between warehouses (FR-18)          | The one remaining item from the proposal                            |
| Email notifications for approvals                   | Out of scope for the MVP; the dashboard list covers it today        |
| Purchase requisitions and vendor bills              | Next steps of procure-to-pay                                        |
| PDF purchase orders                                 | Needed to send POs to vendors                                       |
| Content-Security-Policy header                      | Further hardening after the basic headers added in testing          |
| Dependency upgrades (Prisma 7, Vitest 5 and others) | Open Dependabot pull requests, held back to keep the release stable |

## 11. Deliverables

| Deliverable                  | Location                                                                       |
| ---------------------------- | ------------------------------------------------------------------------------ |
| Source code, `v1.0.0`        | [GitHub repository](https://github.com/naitik-raj17/nexora-erp-naitik-raj)     |
| Live demo                    | [nexora-erp-alpha-virid.vercel.app](https://nexora-erp-alpha-virid.vercel.app) |
| Proposal and system design   | `docs/proposal.md`, `docs/Nexora-ERP-Proposal-and-System-Design.pdf`           |
| Week 1 development report    | `docs/reports/week-1-development-report.md` and PDF                            |
| Testing report               | `docs/reports/testing-report.md` and PDF                                       |
| Final report (this document) | `docs/reports/final-report.md` and PDF                                         |
| API documentation            | `docs/api.md`                                                                  |
| User manual                  | `docs/user-manual.md` and PDF                                                  |
| Presentation                 | `docs/Nexora-ERP-Final-Presentation.pptx`                                      |
