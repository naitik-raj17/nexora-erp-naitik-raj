import { Prisma, type PoStatus, type Unit } from '@prisma/client';
import { PAGE_SIZE, toPage } from '@/lib/pagination';
import { prisma } from '@/lib/prisma';
import { ALL_ROLES, requireRole, type Actor } from '@/server/core/roles';
import { stockWhere, type StockFilter } from '@/server/inventory/stock';
import { poLabel } from '@/lib/format';
import { poTotal, poWhere, type PoFilter } from '@/server/procurement/purchase-orders';

/** POs that are still in flight: waiting for approval or for goods. */
export const OPEN_PO_STATUSES: PoStatus[] = ['SUBMITTED', 'APPROVED', 'PARTIALLY_RECEIVED'];

/** Hard cap on CSV exports so one request cannot pull an unbounded table. */
export const EXPORT_LIMIT = 10_000;

export type LowStockRow = {
  id: string;
  sku: string;
  name: string;
  unit: Unit;
  reorderLevel: Prisma.Decimal;
  onHand: Prisma.Decimal;
};

/**
 * FR-14: active products whose total on hand (all warehouses) is at or below their
 * reorder level. A reorder level of 0 means "not tracked", so those are left out.
 * Most short first.
 */
function lowStockQuery(limit: number, offset: number) {
  return Prisma.sql`
    WITH low AS (
      SELECT p.id, p.sku, p.name, p.unit::text AS unit, p.reorder_level,
             COALESCE(SUM(s.on_hand), 0) AS on_hand
        FROM products p
        LEFT JOIN stock_levels s ON s.product_id = p.id
       WHERE p.is_active AND p.reorder_level > 0
       GROUP BY p.id
      HAVING COALESCE(SUM(s.on_hand), 0) <= p.reorder_level
    )
    SELECT id, sku, name, unit, reorder_level AS "reorderLevel", on_hand AS "onHand",
           COUNT(*) OVER () AS total
      FROM low
     ORDER BY on_hand - reorder_level, name
     LIMIT ${limit} OFFSET ${offset}`;
}

async function queryLowStock(limit: number, offset: number) {
  const rows = await prisma.$queryRaw<(LowStockRow & { total: bigint })[]>(
    lowStockQuery(limit, offset),
  );
  return {
    rows: rows.map(({ id, sku, name, unit, reorderLevel, onHand }): LowStockRow => ({
      id,
      sku,
      name,
      unit,
      reorderLevel,
      onHand,
    })),
    total: rows.length ? Number(rows[0]!.total) : 0,
  };
}

export async function lowStockReport(actor: Actor, page = 1) {
  requireRole(actor, ...ALL_ROLES);
  let res = await queryLowStock(PAGE_SIZE, (page - 1) * PAGE_SIZE);
  // An out-of-range page returns no rows and so no total; fetch it from page 1.
  if (!res.rows.length && page > 1) res = { rows: [], total: (await queryLowStock(1, 0)).total };
  return toPage(res.rows, res.total, page);
}

/** FR-13: KPI counts and the short lists for the dashboard. */
export async function dashboardSummary(actor: Actor) {
  requireRole(actor, ...ALL_ROLES);
  const weekAgo = new Date();
  weekAgo.setHours(0, 0, 0, 0);
  weekAgo.setDate(weekAgo.getDate() - 6);

  const [pendingCount, openCount, receivedThisWeek, pending, low, receipts] = await Promise.all([
    prisma.purchaseOrder.count({ where: { status: 'SUBMITTED' } }),
    prisma.purchaseOrder.count({ where: { status: { in: OPEN_PO_STATUSES } } }),
    prisma.goodsReceipt.count({ where: { receivedOn: { gte: weekAgo } } }),
    prisma.purchaseOrder.findMany({
      where: { status: 'SUBMITTED' },
      include: {
        vendor: { select: { name: true } },
        lines: { select: { quantity: true, unitPrice: true } },
      },
      orderBy: { poNumber: 'asc' },
      take: 5,
    }),
    queryLowStock(5, 0),
    prisma.goodsReceipt.findMany({
      include: {
        purchaseOrder: {
          select: { id: true, poNumber: true, warehouse: { select: { code: true } } },
        },
        receivedBy: { select: { name: true } },
      },
      orderBy: { grnNumber: 'desc' },
      take: 5,
    }),
  ]);

  return {
    counts: { pendingCount, openCount, lowStockCount: low.total, receivedThisWeek },
    pending: pending.map(({ lines, ...po }) => ({ ...po, total: poTotal(lines) })),
    lowStock: low.rows,
    receipts,
  };
}

// ---------- FR-17: CSV exports ----------

export async function stockLevelsExport(actor: Actor, f: StockFilter) {
  requireRole(actor, ...ALL_ROLES);
  const rows = await prisma.stockLevel.findMany({
    where: stockWhere(f),
    include: {
      product: { select: { sku: true, name: true, unit: true, reorderLevel: true } },
      warehouse: { select: { code: true } },
    },
    orderBy: [{ product: { name: 'asc' } }, { warehouse: { code: 'asc' } }],
    take: EXPORT_LIMIT,
  });
  return {
    headers: ['SKU', 'Product', 'Warehouse', 'Unit', 'On hand', 'Reorder level', 'Updated'],
    rows: rows.map((r) => [
      r.product.sku,
      r.product.name,
      r.warehouse.code,
      r.product.unit,
      r.onHand.toString(),
      r.product.reorderLevel.toString(),
      r.updatedAt.toISOString(),
    ]),
  };
}

export async function purchaseOrdersExport(actor: Actor, f: PoFilter) {
  requireRole(actor, ...ALL_ROLES);
  const rows = await prisma.purchaseOrder.findMany({
    where: poWhere(actor, f),
    include: {
      vendor: { select: { name: true } },
      warehouse: { select: { code: true } },
      createdBy: { select: { name: true } },
      lines: { select: { quantity: true, unitPrice: true } },
    },
    orderBy: { poNumber: 'desc' },
    take: EXPORT_LIMIT,
  });
  return {
    headers: [
      'PO',
      'Status',
      'Vendor',
      'Warehouse',
      'Lines',
      'Total (INR)',
      'Expected',
      'Created by',
      'Created',
    ],
    rows: rows.map((r) => [
      poLabel(r.poNumber),
      r.status,
      r.vendor.name,
      r.warehouse.code,
      r.lines.length,
      poTotal(r.lines).toFixed(2),
      r.expectedDate?.toISOString().slice(0, 10) ?? '',
      r.createdBy.name,
      r.createdAt.toISOString(),
    ]),
  };
}

export async function lowStockExport(actor: Actor) {
  requireRole(actor, ...ALL_ROLES);
  const { rows } = await queryLowStock(EXPORT_LIMIT, 0);
  return {
    headers: ['SKU', 'Product', 'Unit', 'On hand', 'Reorder level', 'Shortfall'],
    rows: rows.map((r) => [
      r.sku,
      r.name,
      r.unit,
      r.onHand.toString(),
      r.reorderLevel.toString(),
      r.reorderLevel.minus(r.onHand).toString(),
    ]),
  };
}
