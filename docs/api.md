# Nexora ERP — API Documentation

Nexora ERP is one Next.js application ([ADR 0004](adr/0004-single-nextjs-app.md)). It exposes two kinds of interface:

1. **HTTP endpoints** (Route Handlers under `src/app/api/`): a health check and CSV exports.
2. **Server Actions** (`actions.ts` files under `src/app/`): the write operations behind every form. The browser calls them through React's form `action`. They are not a public REST API.

Both kinds pass through the same **service layer** (`src/server/`), which holds every business rule and role check. A request is therefore checked the same way, whichever entry point it uses.

```
Browser form ──► Server Action ──┐
                                 ├──► Zod schema ──► service function (role check, rules, one DB transaction) ──► PostgreSQL
HTTP GET ─────► Route Handler ───┘
```

## 1. Conventions

| Topic            | Rule                                                                                                                                                                           |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Authentication   | Encrypted, httpOnly, Secure, SameSite=Lax session cookie `nexora_session` (iron-session), set by sign-in. Every endpoint and action except `/api/health` and sign-in needs it. |
| Authorisation    | Every service function calls `requireRole(actor, …)`. Roles: `ADMIN`, `MANAGER`, `STAFF`. A deactivated user's session stops working on the next request.                      |
| Validation       | Input is validated on the server with the Zod schemas in `src/lib/schemas/`. Decimal values are sent as strings (quantities up to 3 decimals, prices up to 2).                 |
| IDs              | UUIDs. A malformed or unknown ID is treated as _not found_.                                                                                                                    |
| Transactions     | Every operation that changes stock or a document's status runs in one database transaction.                                                                                    |
| Security headers | All responses send `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin` and a restrictive `Permissions-Policy`.      |

### Action result

Server Actions that stay on the same page return an `ActionState` (`src/lib/action-state.ts`):

```ts
type ActionState = {
  error?: string; // message for the form's alert
  fieldErrors?: Record<string, string[]>; // messages per field, shown inline
  success?: string; // confirmation message
};
```

| Error raised in the service | Returned to the form                                                        |
| --------------------------- | --------------------------------------------------------------------------- |
| `ZodError`                  | `error: "Please fix the highlighted fields."` plus `fieldErrors`            |
| `ValidationError`           | `error` with the business-rule message, plus `fieldErrors` where it applies |
| `ForbiddenError`            | `error` (the role may not do this)                                          |
| `NotFoundError`             | `error` (the record does not exist)                                         |
| anything else               | rethrown, so it is a server error (500)                                     |

Actions that create or save a record **redirect** on success instead of returning a result.

## 2. HTTP endpoints

### `GET /api/health`

Liveness and database check for deployments and uptime monitoring. No authentication.

| Status | Body                                               |
| ------ | -------------------------------------------------- |
| 200    | `{ "status": "ok", "database": "ok" }`             |
| 503    | `{ "status": "error", "database": "unreachable" }` |

```bash
curl https://nexora-erp-alpha-virid.vercel.app/api/health
```

### `GET /api/export/{report}`

Downloads a report as CSV, using the same filters as the page it came from (FR-17). Any signed-in role can export.

| `report`          | Query parameters                                                        | Columns                                                                          |
| ----------------- | ----------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `stock-levels`    | `q` (SKU or name), `warehouseId`                                        | SKU, Product, Warehouse, Unit, On hand, Reorder level, Updated                   |
| `purchase-orders` | `q` (PO number or vendor), `status`, `vendorId`, `mine=1` (only my POs) | PO, Status, Vendor, Warehouse, Lines, Total (INR), Expected, Created by, Created |
| `low-stock`       | —                                                                       | SKU, Product, Unit, On hand, Reorder level, Shortfall                            |

Response: `200`, `Content-Type: text/csv; charset=utf-8`, `Content-Disposition: attachment; filename="{report}-{YYYY-MM-DD}.csv"`, `Cache-Control: no-store`. The file starts with a UTF-8 byte-order mark so Excel reads names correctly. Values that look like spreadsheet formulas (starting with `=`, `+`, `-`, `@`, tab or carriage return) are neutralised. At most 10,000 rows are exported.

| Status | When                              |
| ------ | --------------------------------- |
| 401    | Not signed in                     |
| 403    | The role may not read this report |
| 404    | Unknown `report` name             |

```bash
# with a session cookie copied from a signed-in browser
curl -b "nexora_session=…" \
  "https://nexora-erp-alpha-virid.vercel.app/api/export/purchase-orders?status=APPROVED" -o pos.csv
```

## 3. Server Actions

Fields are the form-field names sent in the `FormData`. "Roles" is enforced in the service layer; the screen also hides actions a role cannot take.

### Authentication — `src/app/(auth)/sign-in/actions.ts`

| Action          | Fields              | Roles     | Success                                            | Notable errors                                                                                                                                               |
| --------------- | ------------------- | --------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `signInAction`  | `email`, `password` | anyone    | Sets the session cookie, redirects to `/dashboard` | _Email or password is incorrect._ (also for deactivated users); _Too many attempts. Wait a minute and try again._ after 5 failures in a minute for one email |
| `signOutAction` | —                   | signed in | Clears the session, redirects to `/sign-in`        | —                                                                                                                                                            |

### Users — `src/app/(app)/users/actions.ts`

| Action                              | Fields                                                                       | Roles | Success               | Notable errors                                                                     |
| ----------------------------------- | ---------------------------------------------------------------------------- | ----- | --------------------- | ---------------------------------------------------------------------------------- |
| `saveUserAction(id?)`               | `name`, `email`, `role`, `password` (min 8; optional on edit = keep current) | Admin | Redirects to `/users` | _A user with this email already exists._; _You cannot remove your own Admin role._ |
| `setUserActiveAction(id, isActive)` | —                                                                            | Admin | `success` message     | _You cannot deactivate your own account._                                          |

### Master data

| Action                     | File                    | Fields                                                                                             | Roles          | Success                    |
| -------------------------- | ----------------------- | -------------------------------------------------------------------------------------------------- | -------------- | -------------------------- |
| `saveProductAction(id?)`   | `products/actions.ts`   | `sku`, `name`, `categoryId`, `unit` (`PCS` `BOX` `KG` `LITRE` `METRE`), `reorderLevel`, `isActive` | Admin, Manager | Redirects to `/products`   |
| `saveCategoryAction(id?)`  | `categories/actions.ts` | `name`                                                                                             | Admin, Manager | Redirects to `/categories` |
| `saveWarehouseAction(id?)` | `warehouses/actions.ts` | `code` (2–12 letters, digits, dashes), `name`, `address`, `isActive`                               | Admin, Manager | Redirects to `/warehouses` |
| `saveVendorAction(id?)`    | `vendors/actions.ts`    | `name`, `contactName`, `email` (optional, valid), `phone`, `isActive`                              | Admin, Manager | Redirects to `/vendors`    |

SKUs and warehouse codes are stored in capitals. Duplicate SKUs, category names and warehouse codes return a field error such as _A product with this SKU already exists._ Vendor names may repeat. Records are deactivated, never deleted. `isActive` is a checkbox: the form posts `"false"` when it is unticked.

### Stock — `src/app/(app)/stock/actions.ts`

`recordMovementAction(type)` with `type` = `ISSUE` or `ADJUSTMENT`. Fields: `productId`, `warehouseId`, `quantity`, `reason`.

| Type         | Roles                 | Quantity                                  | Effect                                                                  |
| ------------ | --------------------- | ----------------------------------------- | ----------------------------------------------------------------------- |
| `ISSUE`      | Admin, Manager, Staff | Positive, up to 3 decimals                | Lowers on hand and writes an `ISSUE` movement                           |
| `ADJUSTMENT` | Admin, Manager        | Non-zero; positive adds, negative removes | Changes on hand, writes an `ADJUSTMENT` movement and an audit-log entry |

Stock can never go below zero: the update is a single conditional `UPDATE`, backed by a `CHECK (on_hand >= 0)` constraint. A shortfall returns _Not enough stock: N available in this warehouse._ with the field error _Only N available._ An inactive warehouse is rejected.

### Purchase orders — `src/app/(app)/purchase-orders/actions.ts`

#### `savePoAction(id?)`: create or edit a draft

| Field          | Rule                                                                                                                          |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `vendorId`     | An active vendor                                                                                                              |
| `warehouseId`  | An active warehouse (delivery location)                                                                                       |
| `expectedDate` | Optional, `YYYY-MM-DD`                                                                                                        |
| `notes`        | Optional, up to 1,000 characters                                                                                              |
| `lines`        | JSON array of `{ "productId", "quantity", "unitPrice" }`: at least one line, each product once, active products, quantity > 0 |
| `intent`       | `save` keeps it as a draft; `submit` saves and submits it for approval in the same step                                       |

Roles: everyone. Staff may only edit their own drafts, and only drafts can be edited. On success it redirects to `/purchase-orders/{id}`.

#### `transitionPoAction(id)`: change status

Field `transition` = one of:

| Transition | Roles                                                             | From                       | To        | Rule                                                                                            |
| ---------- | ----------------------------------------------------------------- | -------------------------- | --------- | ----------------------------------------------------------------------------------------------- |
| `submit`   | Creator (Staff), Admin, Manager                                   | Draft                      | Submitted | Needs at least one line                                                                         |
| `approve`  | Admin, Manager                                                    | Submitted                  | Approved  | Never the PO's creator (also a database `CHECK`); only one of two concurrent approvals succeeds |
| `reject`   | Admin, Manager                                                    | Submitted                  | Draft     | Field `reason`, at least 3 characters; recorded in the audit log                                |
| `cancel`   | Staff: own POs before approval. Admin, Manager: also approved POs | Draft, Submitted, Approved | Cancelled | Not after any goods are received                                                                |

Returns `success`: _Submitted for approval._, _Purchase order approved._, _Purchase order returned to draft._ or _Purchase order cancelled._

#### `receiveGoodsAction(id)`: goods receipt

| Field            | Rule                                                           |
| ---------------- | -------------------------------------------------------------- |
| `receivedOn`     | `YYYY-MM-DD`, not in the future                                |
| `notes`          | Optional (delivery note, carrier)                              |
| `qty:{poLineId}` | Quantity received now for that PO line; blank or `0` = nothing |

Roles: everyone. The PO must be Approved or Partially received. In one transaction the service locks the PO lines, checks for over-receipt, writes the receipt (`GRN-…`) and its lines, raises stock in the PO's warehouse, writes `RECEIPT` movements, sets the PO to **Partially received** or **Received**, and writes the audit log. A database trigger also rejects over-receipt. On success it redirects to `/purchase-orders/{id}`.

Errors: _You cannot receive more than is outstanding._ (per-line field error); _Goods can only be received against an approved purchase order._; _A line does not belong to this purchase order._

## 4. Read operations

Pages read data by calling service functions directly from Server Components; there is no separate read API. All lists are paginated at 25 rows.

| Area                 | Service function(s)                                                                  | Roles          |
| -------------------- | ------------------------------------------------------------------------------------ | -------------- |
| Dashboard            | `dashboardSummary` in `server/reporting/reports.ts`                                  | All            |
| Low-stock report     | `lowStockReport`                                                                     | All            |
| Stock levels, ledger | `listStockLevels`, `productStock`, `productLedger` in `server/inventory/stock.ts`    | All            |
| Master data          | `list*`, `get*`, `*Options` in `server/inventory/*`, `server/procurement/vendors.ts` | All            |
| Purchase orders      | `listPurchaseOrders`, `getPurchaseOrder` in `server/procurement/purchase-orders.ts`  | All            |
| Audit log            | `listAuditLog` in `server/core/audit.ts`                                             | Admin, Manager |
| Users                | `listUsers`, `getUser` in `server/core/users.ts`                                     | Admin          |

## 5. Tests

Every service function and action path above is covered by the integration tests in `tests/integration/`. The end-to-end tests in `tests/e2e/` drive the main actions through the browser. See the [testing report](reports/testing-report.md).
