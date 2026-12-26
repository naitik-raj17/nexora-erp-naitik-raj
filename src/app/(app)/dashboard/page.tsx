import type { Metadata } from 'next';
import Link from 'next/link';
import { DataTable, RowLink } from '@/components/data-table';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDate, formatMoney, formatQty, grnLabel, poLabel } from '@/lib/format';
import { requireUser } from '@/server/core/auth';
import { canApprovePo } from '@/server/procurement/po-rules';
import { dashboardSummary } from '@/server/reporting/reports';
import { ApproveButton } from './approve-button';

export const metadata: Metadata = { title: 'Dashboard' };

export default async function DashboardPage() {
  const actor = await requireUser();
  const { counts, pending, lowStock, receipts } = await dashboardSummary(actor);

  const kpis = [
    {
      label: 'Pending approvals',
      value: counts.pendingCount,
      href: '/purchase-orders?status=SUBMITTED',
    },
    { label: 'Open purchase orders', value: counts.openCount, href: '/purchase-orders' },
    { label: 'Low-stock items', value: counts.lowStockCount, href: '/reports/low-stock' },
    { label: 'Received this week', value: counts.receivedThisWeek },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((k) => (
          <Card key={k.label}>
            <CardHeader>
              <CardDescription>
                {k.href ? (
                  <Link href={k.href} className="underline-offset-4 hover:underline">
                    {k.label}
                  </Link>
                ) : (
                  k.label
                )}
              </CardDescription>
              <CardTitle className="text-3xl tabular-nums">{k.value}</CardTitle>
            </CardHeader>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle className="text-base">Pending approvals</CardTitle>
          </CardHeader>
          <CardContent>
            <DataTable
              rows={pending}
              rowKey={(r) => r.id}
              empty="Nothing waiting for approval."
              columns={[
                {
                  header: 'PO',
                  cell: (r) => (
                    <RowLink href={`/purchase-orders/${r.id}`}>{poLabel(r.poNumber)}</RowLink>
                  ),
                },
                { header: 'Vendor', cell: (r) => r.vendor.name },
                {
                  header: 'Total',
                  cell: (r) => formatMoney(r.total),
                  className: 'text-right tabular-nums',
                },
                {
                  header: 'Action',
                  cell: (r) =>
                    canApprovePo(actor, r) ? (
                      <div className="flex justify-end gap-2">
                        <ApproveButton id={r.id} />
                        <Link
                          href={`/purchase-orders/${r.id}`}
                          className="text-sm underline-offset-4 hover:underline"
                        >
                          Review
                        </Link>
                      </div>
                    ) : (
                      <span className="block text-right text-sm text-muted-foreground">
                        Awaiting manager
                      </span>
                    ),
                  className: 'text-right',
                },
              ]}
            />
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Low stock</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <DataTable
              rows={lowStock}
              rowKey={(r) => r.id}
              empty="All products are above their reorder level."
              columns={[
                {
                  header: 'Product',
                  cell: (r) => <RowLink href={`/products/${r.id}`}>{r.name}</RowLink>,
                },
                {
                  header: 'On hand / reorder',
                  cell: (r) => `${formatQty(r.onHand)} / ${formatQty(r.reorderLevel)}`,
                  className: 'text-right tabular-nums',
                },
              ]}
            />
            <Link href="/reports/low-stock" className="text-sm underline-offset-4 hover:underline">
              View low-stock report →
            </Link>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent goods receipts</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            rows={receipts}
            rowKey={(r) => r.id}
            empty="No goods received yet."
            columns={[
              { header: 'GRN', cell: (r) => grnLabel(r.grnNumber) },
              {
                header: 'PO',
                cell: (r) => (
                  <RowLink href={`/purchase-orders/${r.purchaseOrder.id}`}>
                    {poLabel(r.purchaseOrder.poNumber)}
                  </RowLink>
                ),
              },
              { header: 'Warehouse', cell: (r) => r.purchaseOrder.warehouse.code },
              { header: 'Received by', cell: (r) => r.receivedBy.name },
              { header: 'Date', cell: (r) => formatDate(r.receivedOn) },
            ]}
          />
        </CardContent>
      </Card>
    </div>
  );
}
