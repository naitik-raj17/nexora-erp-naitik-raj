# Nexora ERP — Testing Report (Milestone M3)

|                   |                                                                                                        |
| ----------------- | ------------------------------------------------------------------------------------------------------ |
| **Intern**        | Naitik Raj · Application ID NXT-2026-01184                                                             |
| **Project**       | Nexora ERP, procure-to-stock (approved proposal, Revision 1)                                           |
| **Phase**         | 5 · Testing (planned Days 15 – 18). Tests run and results recorded on 26 December 2026.                |
| **Build tested**  | Branch `test/m3-testing`, released as `v0.3.0`                                                         |
| **Deployed demo** | [nexora-erp-alpha-virid.vercel.app](https://nexora-erp-alpha-virid.vercel.app) (Vercel + Neon)         |
| **Repository**    | [github.com/naitik-raj17/nexora-erp-naitik-raj](https://github.com/naitik-raj17/nexora-erp-naitik-raj) |

## 1. Summary

| Check                                      | Target (proposal §1)              | Result                                            |
| ------------------------------------------ | --------------------------------- | ------------------------------------------------- |
| Every Must requirement has a passing test  | 14 of 14                          | ✅ 14 of 14                                       |
| Procure-to-stock automated end-to-end test | Create → approve → partial → rest | ✅ Passes in Playwright                           |
| Unit and integration tests                 | All pass                          | ✅ 80 of 80                                       |
| End-to-end tests (Playwright, Chromium)    | All pass                          | ✅ 11 of 11                                       |
| Line coverage of the service layer         | ≥ 70% of `src/server`             | ✅ 93.6% (branches 87.1%, functions 95.1%)        |
| List pages on the deployed demo            | < 2 s                             | ✅ Slowest 1.19 s, typical 0.4 – 0.9 s            |
| Lint, type check, format check, build      | Clean                             | ✅ Clean                                          |
| Demo seeded with 200 products, 100 POs     | 200 / 3 / 20 / 100                | ⚠️ Local and CI: yes. Production: POs incomplete. |

Testing found **four defects**. Three are fixed in this milestone; the fourth (incomplete demo data in production) needs the seed to be re-run against the production database. See section 6.

## 2. Test approach

| Level         | Tool                     | Scope                                                                                          | Where it runs                              |
| ------------- | ------------------------ | ---------------------------------------------------------------------------------------------- | ------------------------------------------ |
| Unit          | Vitest                   | Pure rules: roles, PO status rules, CSV encoding, rate limiter, navigation by role             | Every commit (pre-push) and CI             |
| Integration   | Vitest + PostgreSQL 17   | Every service function against a real database, including concurrency and database constraints | CI, on a disposable `nexora_test` database |
| End-to-end    | Playwright (Chromium)    | Production build in a browser: sign-in, procure-to-stock, stock issue, 768 px layout, headers  | CI, on a freshly seeded `nexora_e2e` DB    |
| Performance   | Playwright timing script | Nine list pages on the deployed demo, three loads each                                         | Manual, against production                 |
| Manual checks | Browser + checklist      | Cookie flags, keyboard focus, labelled fields                                                  | Manual, against production                 |

How to run them:

```bash
pnpm db:up            # PostgreSQL in Docker
pnpm test             # unit + integration (creates nexora_test if missing)
pnpm test:e2e         # builds the app, seeds nexora_e2e, runs Playwright
pnpm vitest run --coverage
```

The e2e setup refuses to empty any database whose name does not contain `e2e`, so it cannot wipe development or production data by mistake.

## 3. Requirement test cases and results

Every Must requirement (FR-01 to FR-14) and every Should requirement that was built (FR-15 to FR-17) has at least one automated test. "I" = integration test, "E" = end-to-end test, "U" = unit test.

| ID    | Requirement (short)                               | Test cases                                                                                                                                                                                                                                                                                                                                                                                       | Result  |
| ----- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------- |
| FR-01 | Sign in / out; deactivated users blocked          | I: accepts right password with any email case; rejects wrong password with a generic message; rejects a deactivated user. E: signed-out visitor redirected; wrong password shows an alert; each role signs in                                                                                                                                                                                    | ✅ Pass |
| FR-02 | Admin manages users and roles                     | I: only Admin lists/creates users; lower-cases email and hashes password; duplicate email rejected; blank password keeps the old one; deactivate/reactivate, never yourself                                                                                                                                                                                                                      | ✅ Pass |
| FR-03 | Server-side role checks; UI hides actions         | U: role matrix, menu per role. I: Staff blocked from master-data writes, approvals, adjustments, users, audit log. E: Staff has no Users link and `/users` sends them to the dashboard                                                                                                                                                                                                           | ✅ Pass |
| FR-04 | Products with search and pagination               | I: SKU upper-cased and unique; reorder level validated; search by SKU/name, filter by category, 25 per page; deactivate; unknown id → not found                                                                                                                                                                                                                                                  | ✅ Pass |
| FR-05 | Warehouses and categories                         | I: category names unique; blank name rejected; search and sort; product counts; warehouse codes upper-cased and unique; search by code/name; deactivate; options list active only; bad ids → not found; Staff cannot write                                                                                                                                                                       | ✅ Pass |
| FR-06 | Vendors                                           | I: email optional but valid; search by name/contact/email; duplicate names allowed; active-only options; Staff read-only; bad ids → not found                                                                                                                                                                                                                                                    | ✅ Pass |
| FR-07 | Stock on hand per product per warehouse           | I: levels per warehouse with search and warehouse filter                                                                                                                                                                                                                                                                                                                                         | ✅ Pass |
| FR-08 | Issue / adjust with reason; never below zero      | I: adjustments add/remove with movement + audit row; Admin/Manager only; reason and non-zero quantity required; cannot go below zero; Staff issue stored as negative; over-issue blocked and writes nothing; no-stock warehouse blocked; inactive warehouse rejected; two concurrent issues cannot oversell. E: over-issue shows "Not enough stock" and "Only N available"; valid issue succeeds | ✅ Pass |
| FR-09 | Movement history filterable by warehouse and date | I: ledger newest first with warehouse and date filters                                                                                                                                                                                                                                                                                                                                           | ✅ Pass |
| FR-10 | Create PO, save draft, submit                     | I: draft with lines and total; rejects no lines, duplicate products, zero quantity, inactive vendor; Staff edit only own drafts. E: Staff creates and submits a PO in the browser                                                                                                                                                                                                                | ✅ Pass |
| FR-11 | Approve / reject; never your own PO               | I: draft → submitted → approved with approver and audit; own PO and Staff blocked; database blocks self-approval; reject returns to draft with reason; draft cannot be approved; two managers approving at once → one clear error. E: Staff sees no Approve button; Manager approves                                                                                                             | ✅ Pass |
| FR-12 | Goods receipt, full or partial                    | I: full receipt raises stock and marks Received; partial → Partially received → Received; over-receipt rejected per line and changes nothing; database blocks over-receipt; concurrent receipts never exceed ordered. E: receive 4 of 10, then the remaining 6 (pre-filled); over-receipt shows a field error                                                                                    | ✅ Pass |
| FR-13 | Dashboard KPIs and lists                          | I: counts pending, open, low-stock and received this week. E: dashboard loads for each role and fits 768 px                                                                                                                                                                                                                                                                                      | ✅ Pass |
| FR-14 | Low-stock report                                  | I: active products at or below reorder level summed across warehouses; out-of-range page keeps the total                                                                                                                                                                                                                                                                                         | ✅ Pass |
| FR-15 | Audit log (Should)                                | I: newest first with references; Admin and Manager only                                                                                                                                                                                                                                                                                                                                          | ✅ Pass |
| FR-16 | Cancel PO with nothing received (Should)          | I: Staff cancel own unapproved POs; managers cancel approved ones; cancel blocked after a receipt                                                                                                                                                                                                                                                                                                | ✅ Pass |
| FR-17 | CSV export (Should)                               | U: CSV encoding and formula neutralising. I: exports apply list filters                                                                                                                                                                                                                                                                                                                          | ✅ Pass |
| FR-18 | Stock transfer (Could)                            | Not built, as agreed at cut line 1                                                                                                                                                                                                                                                                                                                                                               | —       |

## 4. Non-functional requirements

| ID     | Requirement                                                                                    | How it was checked                                                                                                                      | Result                             |
| ------ | ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| NFR-01 | bcrypt cost 12; encrypted httpOnly, Secure, SameSite=Lax cookie; rate limit                    | I: sixth attempt in a minute blocked. Manual on production: `nexora_session` is httpOnly, Secure, SameSite=Lax                          | ✅ Pass                            |
| NFR-02 | Role checks on the server, never only in the UI                                                | I: each write service called with a forbidden role throws `ForbiddenError`; E: `/users` as Staff redirects                              | ✅ Pass                            |
| NFR-03 | One transaction per stock/status change; DB blocks negative stock, over-receipt, self-approval | I: concurrent issue, concurrent receipt and concurrent approval tests; direct-SQL constraint tests                                      | ✅ Pass                            |
| NFR-04 | Zod on the server; same schemas drive inline errors                                            | I: invalid input rejected for every entity; E: field errors shown on receipt and issue forms                                            | ✅ Pass                            |
| NFR-05 | 25 rows per page; list pages < 2 s on the deployed demo                                        | Timing script, section 5                                                                                                                | ✅ Pass                            |
| NFR-06 | Works from 768 px; labelled fields; keyboard; visible focus                                    | E: nine pages at 768 px have no sideways scroll and no unlabelled control. Manual: Tab moves through the menu with a visible focus ring | ✅ Pass after fixes BUG-01, BUG-02 |
| NFR-07 | TypeScript strict, ESLint, Prettier, service layer; CI on every PR                             | CI runs format, lint, type check, tests, build and e2e on every pull request                                                            | ✅ Pass                            |
| NFR-08 | `docker compose up`, migrate, seed, dev run the app locally                                    | The e2e setup does the same steps (create DB, migrate, seed, run) on every run                                                          | ✅ Pass                            |

## 5. Performance (NFR-05)

Measured on 26 December 2026 against the production deployment, signed in as the Manager, three loads per page (full page load, including server rendering on Vercel and queries on Neon).

| Page                 | Rows shown | Load times (ms) | Worst  |
| -------------------- | ---------- | --------------- | ------ |
| `/dashboard`         | 8          | 536, 417, 894   | 0.89 s |
| `/products`          | 25         | 1188, 599, 851  | 1.19 s |
| `/categories`        | 8          | 811, 762, 407   | 0.81 s |
| `/warehouses`        | 3          | 429, 391, 445   | 0.45 s |
| `/vendors`           | 20         | 426, 468, 401   | 0.47 s |
| `/purchase-orders`   | 6          | 464, 427, 760   | 0.76 s |
| `/stock`             | 25         | 602, 675, 763   | 0.76 s |
| `/reports/low-stock` | 25         | 832, 677, 462   | 0.83 s |
| `/audit-log`         | 14         | 589, 908, 423   | 0.91 s |

Every page is under the 2-second target. The first load of `/products` is the slowest because the Neon compute was waking up. The purchase-order list on production holds only 6 POs (see BUG-04), so its figure should be re-measured once the demo data is complete.

## 6. Defects found

| ID     | Found by            | Description                                                                                                                                                                  | Severity | Status                                                                                              |
| ------ | ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | --------------------------------------------------------------------------------------------------- |
| BUG-01 | E2E 768 px check    | New PO form scrolled sideways by 18 px at 768 px: the five-column line grid switched on at 640 px, but beside the 240 px menu only 480 px is left.                           | Medium   | ✅ Fixed: the line grid now switches at 1024 px                                                     |
| BUG-02 | E2E 768 px check    | Dashboard scrolled sideways by 30 px when the pending-approvals list had long vendor names: the grid column grew to fit the table instead of letting the table scroll.       | Medium   | ✅ Fixed: the dashboard grid column can shrink (`grid-cols-1`)                                      |
| BUG-03 | Manual header check | Responses had no `X-Content-Type-Options`, `X-Frame-Options` or `Referrer-Policy` headers, so the app could be framed by another site (click-jacking).                       | Medium   | ✅ Fixed in `next.config.ts`; covered by an e2e test                                                |
| BUG-04 | Performance run     | The production database holds about 6 purchase orders instead of the 100 the seed creates. The seed most likely stopped on Prisma's 5-second transaction limit against Neon. | Medium   | ⚠️ Open: timeout raised in PR #23; the seed must be re-run on production (it resumes up to 100 POs) |

No defects were found in the business rules: every integration test passed on the first run of this phase.

## 7. Coverage

`pnpm vitest run --coverage` on the service layer (`src/server`):

| Metric    | Result |
| --------- | ------ |
| Lines     | 93.6%  |
| Branches  | 87.1%  |
| Functions | 95.1%  |

The lowest file is `core/auth.ts` (52.5%): the uncovered lines read the session cookie inside a Next.js request, which only the end-to-end tests exercise. Up from 84.9% at the end of the development week.

## 8. Exit criteria for M3

- [x] All Must requirements pass their tests.
- [x] Automated procure-to-stock test with a partial receipt passes.
- [x] Service-layer coverage at or above 70%.
- [x] List pages under 2 seconds on the deployed demo.
- [x] All found defects fixed or recorded with a plan (BUG-04).
- [ ] Tag `v0.3.0` on `main` once this pull request is merged.
