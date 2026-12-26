# Nexora ERP — User Manual

Version 1.0 · for Nexora ERP `v1.0.0`

Nexora ERP runs the **procure-to-stock** cycle for a small business. Staff raise purchase orders, a manager approves them, and goods receipts raise stock in the right warehouse. The dashboard shows what needs attention.

**Demo:** [nexora-erp-alpha-virid.vercel.app](https://nexora-erp-alpha-virid.vercel.app)

| Demo account          | Role    | Password      |
| --------------------- | ------- | ------------- |
| `admin@nexora.test`   | Admin   | `Nexora@2026` |
| `manager@nexora.test` | Manager | `Nexora@2026` |
| `staff@nexora.test`   | Staff   | `Nexora@2026` |

## Contents

1. [Roles and what each can do](#1-roles-and-what-each-can-do)
2. [Signing in and out](#2-signing-in-and-out)
3. [The dashboard](#3-the-dashboard)
4. [Purchase orders](#4-purchase-orders)
5. [Approving or rejecting a purchase order](#5-approving-or-rejecting-a-purchase-order)
6. [Receiving goods](#6-receiving-goods)
7. [Stock levels, issues and adjustments](#7-stock-levels-issues-and-adjustments)
8. [Reports and CSV export](#8-reports-and-csv-export)
9. [Master data: products, categories, warehouses, vendors](#9-master-data-products-categories-warehouses-vendors)
10. [Users and the audit log (Admin and Manager)](#10-users-and-the-audit-log-admin-and-manager)
11. [Messages you may see](#11-messages-you-may-see)
12. [Running Nexora ERP on your own computer](#12-running-nexora-erp-on-your-own-computer)

## 1. Roles and what each can do

Every user has exactly one role. The menu only shows what your role can use, and the server checks your role again on every action.

| Feature                                      | Admin                    | Manager           | Staff                    |
| -------------------------------------------- | ------------------------ | ----------------- | ------------------------ |
| Users                                        | Create, edit, deactivate | —                 | —                        |
| Products, categories, warehouses, vendors    | Create, edit             | Create, edit      | View                     |
| Purchase orders: create, edit draft, submit  | Yes                      | Yes               | Own POs                  |
| Purchase orders: approve or reject           | Yes, not your own        | Yes, not your own | —                        |
| Purchase orders: cancel                      | Yes                      | Yes               | Own POs, before approval |
| Goods receipts                               | Yes                      | Yes               | Yes                      |
| Stock issue                                  | Yes                      | Yes               | Yes                      |
| Stock adjustment                             | Yes                      | Yes               | —                        |
| Dashboard, stock levels, reports, CSV export | Yes                      | Yes               | Yes                      |
| Audit log                                    | Yes                      | Yes               | —                        |

## 2. Signing in and out

![Sign-in page](images/manual/01-sign-in.png)

1. Open the app. If you are not signed in you are taken to **Sign in**.
2. Enter your email and password and press **Sign in**. Email is not case-sensitive.
3. You land on the **Dashboard**.

To sign out, press **Sign out** at the top right.

- A wrong email or password shows _"Email or password is incorrect."_ The message does not say which one was wrong.
- After five failed attempts in one minute for the same email, you see _"Too many attempts. Wait a minute and try again."_
- If an Admin deactivates your account, you are signed out on your next click and cannot sign in again.

## 3. The dashboard

![Dashboard, Manager view](images/manual/02-dashboard-manager.png)

The dashboard has four figures at the top. Click any of them to open the matching list.

| Figure               | Meaning                                                              |
| -------------------- | -------------------------------------------------------------------- |
| Pending approvals    | POs submitted and waiting for a manager                              |
| Open purchase orders | POs approved or partly received: goods still expected                |
| Low-stock items      | Active products whose total on hand is at or below the reorder level |
| Received this week   | Goods receipts recorded in the last seven days                       |

Below the figures:

- **Pending approvals:** Managers and Admins can press **Approve** directly here, or **Review** to open the PO first. A PO you created yourself shows _"Awaiting manager"_ because you cannot approve it.
- **Low stock:** the five items most short of their reorder level, with a link to the full report.
- **Recent goods receipts.**

Staff see the same page without the Approve buttons.

![Dashboard, Staff view](images/manual/15-dashboard-staff.png)

## 4. Purchase orders

Menu: **Procurement → Purchase orders**

![Purchase order list](images/manual/03-purchase-orders.png)

The list shows 25 POs per page. Search by PO number or vendor name and filter by status. **Export CSV** downloads the list with the same filters.

A PO moves through these statuses:

```
Draft → Submitted → Approved → Partially received → Received
          │  ▲          │
   reject │  │ submit   └──── Cancelled (only before anything is received)
          ▼  │
         Draft
```

### Creating a purchase order

![New purchase order](images/manual/04-new-po.png)

1. Press **New purchase order**.
2. Choose the **Vendor** and the warehouse to **Deliver to**. Optionally add an expected date and notes.
3. For each line, choose a **product** and enter the **quantity** and **unit price** (₹). The line total and PO total update as you type. Use **Add line** for more products. Each product can appear only once.
4. Press **Save draft** to keep working on it later, or **Save and submit for approval** to send it to a manager.

Staff can edit only their own draft POs. A submitted PO can no longer be edited unless a manager rejects it back to draft.

### Cancelling a purchase order

Open the PO and press **Cancel PO**, then confirm. Staff can cancel their own POs before approval. Managers and Admins can also cancel approved POs, as long as nothing has been received yet. Cancelling cannot be undone.

## 5. Approving or rejecting a purchase order

_Managers and Admins only._

![Submitted PO, Manager view](images/manual/05-po-approval.png)

1. Open the PO from **Pending approvals** on the dashboard, or filter the PO list by _Submitted_.
2. Check the vendor, warehouse and lines.
3. Press **Approve**, or open **Reject and return to draft**, type a reason and press **Reject**.

- **Nobody can approve their own PO.** This is enforced by the database as well as the screen.
- A rejected PO goes back to **Draft** with the reason recorded in its history, so the creator can fix and resubmit it.
- If two managers approve the same PO at the same moment, one succeeds and the other sees _"Only submitted purchase orders can be approved or rejected."_

## 6. Receiving goods

When goods arrive for an **Approved** or **Partially received** PO:

1. Open the PO and press **Receive goods**.
2. Check **Received on** (today by default; future dates are not allowed) and add a delivery-note reference in **Notes** if you have one.
3. For each line, **Receive now** is pre-filled with the outstanding quantity. Change it to what actually arrived, or to `0` for lines that did not arrive.
4. Press **Record receipt**.

![Recording a goods receipt](images/manual/06-goods-receipt.png)

What happens:

- Stock rises in the PO's warehouse straight away, and each line gets a movement in the product's history with the receipt number (`GRN-…`).
- If everything ordered has now arrived, the PO becomes **Received**. Otherwise it becomes **Partially received**, and you can record the rest later.
- You cannot receive more than is outstanding on a line. The line shows an error and nothing is saved.

![PO after a partial receipt](images/manual/07-po-partially-received.png)

## 7. Stock levels, issues and adjustments

### Stock levels

Menu: **Inventory → Stock levels**

![Stock levels](images/manual/08-stock-levels.png)

Shows on hand for every product in every warehouse. Search by SKU or name, filter by warehouse, and use **Export CSV** to download the view.

### Movement history

Open a product and choose **Movement history** to see every receipt, issue and adjustment, newest first. Filter by warehouse and date range.

![Movement history](images/manual/11-movement-history.png)

### Issuing stock (goods out)

Menu: **Stock levels → Issue stock**

1. Choose the product and warehouse.
2. Enter the quantity and a reason (for example, the job or customer).
3. Press **Issue stock**.

**Stock can never go below zero.** If you try to issue more than is on hand, nothing is saved and you see how much is available:

![Issue blocked: not enough stock](images/manual/09-stock-issue-blocked.png)

### Adjusting stock

_Managers and Admins only._ Use **Adjust stock** after a stock count or for damaged goods. Enter a positive quantity to add stock or a negative one to remove it, with a reason. Adjustments are recorded in the audit log.

## 8. Reports and CSV export

### Low-stock report

Menu: **Reports → Low-stock report**

![Low-stock report](images/manual/10-low-stock-report.png)

Lists active products whose total on hand across all warehouses is at or below their reorder level, the most short first. A reorder level of `0` means the product is not tracked. Use this list to decide what to order next.

### CSV export

**Export CSV** appears on Stock levels, Purchase orders and the Low-stock report. The file uses the filters currently on the page, opens in Excel or Google Sheets, and holds up to 10,000 rows.

## 9. Master data: products, categories, warehouses, vendors

Everyone can view master data. Managers and Admins can add and edit it.

![Products](images/manual/13-products.png)

| Item      | Fields and rules                                                                                                                                              |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Product   | SKU (unique, stored in capitals), name, category, unit (pieces, box, kg, litre, metre…), reorder level, active. Inactive products cannot be added to new POs. |
| Category  | Name, unique. Categories group products for search and filtering.                                                                                             |
| Warehouse | Code (2–12 letters, digits or dashes, unique, stored in capitals), name, address, active. Stock cannot be moved in an inactive warehouse.                     |
| Vendor    | Name, contact person, email, phone, active. Two vendors may share a name (for example, two branches). Inactive vendors cannot be chosen on new POs.           |

![Vendors](images/manual/14-vendors.png)

Records are never deleted, because old POs and movements refer to them. Untick **Active** to retire one.

## 10. Users and the audit log (Admin and Manager)

### Users (Admin only)

Menu: **Admin → Users**

![Users](images/manual/16-users.png)

1. Press **New user**, enter name, email, role and an initial password, and save.
2. To change a role or reset a password, open the user. Leave the password blank to keep the current one.
3. Untick **Active** to deactivate a user. Their session stops working on their next click. An Admin cannot deactivate themself.

![New user form](images/manual/17-new-user.png)

### Audit log (Admin and Manager)

Menu: **Admin → Audit log**

![Audit log](images/manual/12-audit-log.png)

A read-only record of who did what and when: PO created, submitted, approved, rejected (with reason), received and cancelled, and stock adjusted.

## 11. Messages you may see

| Message                                                       | What it means and what to do                                                             |
| ------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| _Email or password is incorrect._                             | Check both and try again.                                                                |
| _Too many attempts. Wait a minute and try again._             | Five failed sign-ins in a minute for this email. Wait one minute.                        |
| _Not enough stock: N available in this warehouse._            | You tried to issue more than is on hand. Issue at most N, or receive more stock first.   |
| _You cannot approve or reject your own purchase order._       | Ask another Manager or an Admin to approve it.                                           |
| _You cannot receive more than is outstanding._                | That quantity is more than is still outstanding on the line.                             |
| _A … with this name / SKU / code already exists._             | Names of categories and codes of warehouses and SKUs must be unique.                     |
| You are sent back to the dashboard when opening a page        | Your role cannot use that page.                                                          |
| _Only submitted purchase orders can be approved or rejected._ | Someone else already approved or rejected it. Reload the page to see its current status. |

## 12. Running Nexora ERP on your own computer

Requirements: Node.js 24, pnpm 9 and Docker.

```bash
git clone https://github.com/naitik-raj17/nexora-erp-naitik-raj.git
cd nexora-erp-naitik-raj
cp .env.example .env        # then set SESSION_SECRET to a random 32+ character string
pnpm install
pnpm db:up                  # PostgreSQL 17 in Docker
pnpm db:migrate             # create the tables
pnpm db:seed                # demo users, 200 products, 3 warehouses, 20 vendors, 100 POs
pnpm dev                    # http://localhost:3000
```

Sign in with any demo account from the top of this manual. To check everything works: `pnpm test` (unit and integration) and `pnpm test:e2e` (browser tests).
