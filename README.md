# Nexora ERP — procure-to-stock

A web application that runs the **procure-to-stock** cycle for a small business:

1. Staff raise purchase orders and managers approve them.
2. Goods receipts (full or partial) raise stock in the right warehouse automatically.
3. A dashboard shows what is pending, what is open and what is running low.

It is the first module set of a larger ERP and is built during the Nexora Technologies 21-Day Fullstack Development Internship.

> **Status: `v1.0.0` released.** All 14 Must and 3 Should requirements are built and tested (91 automated tests, 93.6% service-layer coverage). Live demo: **[nexora-erp-alpha-virid.vercel.app](https://nexora-erp-alpha-virid.vercel.app)**.

|               |                                                                                                                         |
| ------------- | ----------------------------------------------------------------------------------------------------------------------- |
| **Programme** | Nexora Technologies 21-Day Fullstack Development Internship (individual project)                                        |
| **Schedule**  | Day 1 = Mon 16 Nov 2026 → Day 21 = Sun 6 Dec 2026. Development Days 8–14, testing Days 15–18, documentation Days 19–21. |
| **Modules**   | Core (users, roles) · Inventory · Procurement · Dashboard and reports                                                   |
| **Stack**     | Next.js 16 · TypeScript · Tailwind CSS + shadcn/ui · Prisma · PostgreSQL 17 · Vitest · Playwright                       |
| **Hosting**   | Vercel (app) + Neon (PostgreSQL)                                                                                        |

## Documents

| Document                                                                                               | Contents                                                |
| ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------- |
| [Final project report](docs/reports/final-report.md) ([PDF](docs/reports/Nexora-ERP-Final-Report.pdf)) | What was built, results, lessons, future work           |
| [User manual](docs/user-manual.md) ([PDF](docs/Nexora-ERP-User-Manual.pdf))                            | How to use every screen, by role                        |
| [Final presentation (PPTX)](docs/Nexora-ERP-Final-Presentation.pptx)                                   | 11-slide project presentation                           |
| [Testing report](docs/reports/testing-report.md) ([PDF](docs/reports/Nexora-ERP-Testing-Report.pdf))   | Test cases per requirement, performance, defects        |
| [Week 1 development report](docs/reports/week-1-development-report.md)                                 | Development progress, Days 8 – 14                       |
| [Proposal and system design (PDF)](docs/Nexora-ERP-Proposal-and-System-Design.pdf)                     | The submission document (Revision 1)                    |
| [Proposal and system design (Markdown)](docs/proposal.md)                                              | Same content, readable on GitHub                        |
| [API documentation](docs/api.md)                                                                       | HTTP endpoints, Server Actions, roles, errors           |
| [Architecture](docs/architecture.md)                                                                   | Layers, request lifecycle, workflows, deployment        |
| [Database design and ERD](docs/erd.md)                                                                 | 12 tables, constraints, design rules, concerns resolved |
| [Architecture decision records](docs/adr/README.md)                                                    | Why one Next.js app, fixed roles, session cookies       |
| [Contributing guide](CONTRIBUTING.md)                                                                  | Setup, branching, commits, definition of done           |
| [Changelog](CHANGELOG.md)                                                                              | Release notes per milestone                             |
| [Phase reviews](docs/retros.md)                                                                        | One entry per Nexora phase                              |

## MVP at a glance

| Module                | Features                                                                                                  |
| --------------------- | --------------------------------------------------------------------------------------------------------- |
| Core                  | Sign-in and sign-out, user management, three roles (Admin, Manager, Staff), audit log                     |
| Inventory             | Products, categories, warehouses, stock levels per warehouse, stock issue and adjustment, movement ledger |
| Procurement           | Vendors, purchase orders with approval (no self-approval), full and partial goods receipts                |
| Dashboard and reports | Pending approvals, open POs, low-stock list and report, CSV export                                        |

Out of scope for the 21 days: Finance, HR and payroll, requisitions, emails, PDFs, multi-currency. See [section 2 of the proposal](docs/proposal.md#2-project-scope-and-boundaries).

![procure-to-stock workflow](docs/images/procure-to-stock.png)

## 21-day plan

![timeline](docs/images/timeline.png)

| Phase             | Days  | Milestone and deliverable                                                            |
| ----------------- | ----- | ------------------------------------------------------------------------------------ |
| 1 · Onboarding    | 1–3   | Acknowledgement form ✓                                                               |
| 2 · Proposal      | 4–7   | Proposal, Revision 1, approval ✓                                                     |
| 3 · Core features | 8–11  | **M1** working prototype `v0.1.0`: sign-in, roles, master data, stock ✓              |
| 4 · Integration   | 12–14 | **M2** integrated build `v0.2.0`: POs, approval, goods receipts → stock, dashboard ✓ |
| 5 · Testing       | 15–18 | **M3** tested version `v0.3.0` and testing report ✓                                  |
| 6 · Documentation | 19–21 | **M4** final report, user manual, presentation, `v1.0.0` ✓                           |

The day-by-day plan is in [section 10 of the proposal](docs/proposal.md#103-day-by-day-implementation-plan).

## Getting started

Requires Node.js 24 (see `.nvmrc`), pnpm 9 through Corepack, and Docker.

```bash
git clone https://github.com/naitik-raj17/nexora-erp-naitik-raj.git
cd nexora-erp-naitik-raj
corepack enable && pnpm install
cp .env.example .env
docker compose up -d      # PostgreSQL 17
pnpm db:migrate && pnpm db:seed
pnpm dev                  # http://localhost:3000
```

Other scripts: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e`, `pnpm build`, `pnpm db:studio`. `GET /api/health` reports app and database status.

Demo accounts (password `Nexora@2026` for all three):

| Role    | Email                 |
| ------- | --------------------- |
| Admin   | `admin@nexora.test`   |
| Manager | `manager@nexora.test` |
| Staff   | `staff@nexora.test`   |

`pnpm test` runs unit and integration tests against a separate `nexora_test` database (created on first run). `pnpm test:e2e` builds the app and runs the Playwright browser tests against a freshly seeded `nexora_e2e` database (run `pnpm exec playwright install chromium` once first).

## Repository structure

```
├── src/                 # Next.js app: app/, components/, server/ (service layer), lib/
├── prisma/              # schema.prisma, migrations, seed.ts
├── tests/               # unit/ and integration/ (Vitest), e2e/ (Playwright)
├── docs/                # proposal, architecture, ERD, ADRs, reports, user manual, presentation, images
├── .github/             # CI, CodeQL, Dependabot, PR and issue templates
├── docker-compose.yml   # local PostgreSQL 17
└── .env.example
```

## Author

**Naitik Raj** · [@naitik-raj17](https://github.com/naitik-raj17) · Application ID NXT-2026-01184
