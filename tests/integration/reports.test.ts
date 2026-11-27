import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { adjustStock } from '@/server/inventory/stock';
import {
  approvePurchaseOrder,
  createPurchaseOrder,
  submitPurchaseOrder,
} from '@/server/procurement/purchase-orders';
import { receiveGoods } from '@/server/procurement/receipts';
import {
  dashboardSummary,
  lowStockExport,
  lowStockReport,
  purchaseOrdersExport,
  stockLevelsExport,
} from '@/server/reporting/reports';
import { makeActor, makeStockFixture, resetDb } from '../helpers/db';

beforeEach(resetDb);

/** Reorder level is 5 for every fixture product. */
async function stocked(qty: string, manager: Awaited<ReturnType<typeof makeActor>>) {
  const f = await makeStockFixture();
  if (qty !== '0')
    await adjustStock(manager, {
      productId: f.product.id,
      warehouseId: f.warehouse.id,
      quantity: qty,
      reason: 'Opening balance',
    });
  return f;
}

describe('low-stock report (FR-14)', () => {
  it('lists active products at or below reorder level, summed across warehouses', async () => {
    const manager = await makeActor('MANAGER');
    const none = await stocked('0', manager); // 0 ≤ 5
    const equal = await stocked('5', manager); // 5 ≤ 5
    const plenty = await stocked('9', manager); // above
    const split = await stocked('3', manager); // 3 here + 3 elsewhere = 6 > 5
    const wh2 = await prisma.warehouse.create({ data: { code: 'WH-X', name: 'Second' } });
    await adjustStock(manager, {
      productId: split.product.id,
      warehouseId: wh2.id,
      quantity: '3',
      reason: 'Opening balance',
    });
    const inactive = await stocked('0', manager);
    await prisma.product.update({ where: { id: inactive.product.id }, data: { isActive: false } });
    const untracked = await stocked('0', manager);
    await prisma.product.update({ where: { id: untracked.product.id }, data: { reorderLevel: 0 } });

    const report = await lowStockReport(manager);
    expect(report.rows.map((r) => r.id)).toEqual([none.product.id, equal.product.id]);
    expect(report.total).toBe(2);
    expect(report.rows[0]!.onHand.toString()).toBe('0');
    expect(report.rows.map((r) => r.id)).not.toContain(plenty.product.id);

    const csv = await lowStockExport(manager);
    expect(csv.rows[0]).toEqual([none.product.sku, none.product.name, 'PCS', '0', '5', '5']);
  });

  it('keeps the total on an out-of-range page', async () => {
    const manager = await makeActor('MANAGER');
    await stocked('0', manager);
    const page = await lowStockReport(manager, 9);
    expect(page).toMatchObject({ rows: [], total: 1, pageCount: 1 });
  });
});

describe('dashboard (FR-13)', () => {
  it('counts pending, open, low-stock and received this week', async () => {
    const manager = await makeActor('MANAGER');
    const staff = await makeActor('STAFF');
    const { product, warehouse } = await stocked('0', manager);
    const vendor = await prisma.vendor.create({ data: { name: 'Acme' } });
    const newPo = (qty: string) =>
      createPurchaseOrder(staff, {
        vendorId: vendor.id,
        warehouseId: warehouse.id,
        notes: '',
        lines: JSON.stringify([{ productId: product.id, quantity: qty, unitPrice: '2' }]),
      });

    await newPo('1'); // draft: not open
    const pending = await newPo('3');
    await submitPurchaseOrder(staff, pending.id);
    const received = await newPo('10');
    await submitPurchaseOrder(staff, received.id);
    await approvePurchaseOrder(manager, received.id);
    const line = await prisma.purchaseOrderLine.findFirstOrThrow({
      where: { purchaseOrderId: received.id },
    });
    await receiveGoods(staff, received.id, {
      receivedOn: new Date().toISOString().slice(0, 10),
      lines: JSON.stringify([{ purchaseOrderLineId: line.id, quantity: '4' }]),
    });

    const d = await dashboardSummary(staff);
    expect(d.counts).toEqual({
      pendingCount: 1,
      openCount: 2, // submitted + partially received
      lowStockCount: 1, // 4 on hand, reorder level 5
      receivedThisWeek: 1,
    });
    expect(d.pending.map((p) => p.id)).toEqual([pending.id]);
    expect(d.pending[0]!.total.toString()).toBe('6');
    expect(d.lowStock[0]!.onHand.toString()).toBe('4');
    expect(d.receipts).toHaveLength(1);
  });
});

describe('CSV exports (FR-17)', () => {
  it('apply the list filters', async () => {
    const manager = await makeActor('MANAGER');
    const staff = await makeActor('STAFF');
    const a = await stocked('7', manager);
    await stocked('2', manager);

    const stock = await stockLevelsExport(staff, { q: a.product.sku });
    expect(stock.rows).toEqual([
      [a.product.sku, a.product.name, a.warehouse.code, 'PCS', '7', '5', expect.any(String)],
    ]);

    const vendor = await prisma.vendor.create({ data: { name: 'Zeta, Ltd' } });
    const mk = (by: typeof staff) =>
      createPurchaseOrder(by, {
        vendorId: vendor.id,
        warehouseId: a.warehouse.id,
        notes: '',
        lines: JSON.stringify([{ productId: a.product.id, quantity: '3', unitPrice: '2.5' }]),
      });
    await mk(staff);
    await mk(manager);
    const mine = await purchaseOrdersExport(staff, { mine: true });
    expect(mine.rows).toHaveLength(1);
    expect(mine.rows[0]).toEqual([
      'PO-000001',
      'DRAFT',
      'Zeta, Ltd',
      a.warehouse.code,
      1,
      '7.50',
      '',
      staff.name,
      expect.any(String),
    ]);
    expect((await purchaseOrdersExport(staff, { status: 'SUBMITTED' })).rows).toHaveLength(0);
  });
});
