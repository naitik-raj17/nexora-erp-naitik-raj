import type { Metadata } from 'next';
import { DataTable, RowLink } from '@/components/data-table';
import { ExportButton } from '@/components/export-button';
import { PageHeader } from '@/components/page-header';
import { Pagination } from '@/components/pagination';
import { formatQty } from '@/lib/format';
import { parsePage } from '@/lib/pagination';
import { requireUser } from '@/server/core/auth';
import { lowStockReport } from '@/server/reporting/reports';

export const metadata: Metadata = { title: 'Low-stock report' };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** FR-14: products whose total on hand across all warehouses is at or below the reorder level. */
export default async function LowStockPage({ searchParams }: Props) {
  const actor = await requireUser();
  const sp = await searchParams;
  const result = await lowStockReport(actor, parsePage(sp.page));

  return (
    <>
      <PageHeader
        title="Low-stock report"
        description="Active products at or below their reorder level, across all warehouses. Most short first."
        actions={<ExportButton report="low-stock" />}
      />
      <DataTable
        rows={result.rows}
        rowKey={(r) => r.id}
        empty="All products are above their reorder level."
        columns={[
          { header: 'SKU', cell: (r) => <RowLink href={`/products/${r.id}`}>{r.sku}</RowLink> },
          { header: 'Product', cell: (r) => r.name },
          {
            header: 'On hand',
            cell: (r) => `${formatQty(r.onHand)} ${r.unit.toLowerCase()}`,
            className: 'text-right tabular-nums',
          },
          {
            header: 'Reorder level',
            cell: (r) => formatQty(r.reorderLevel),
            className: 'text-right tabular-nums',
          },
          {
            header: 'Shortfall',
            cell: (r) => formatQty(r.reorderLevel.minus(r.onHand)),
            className: 'text-right tabular-nums font-medium',
          },
        ]}
      />
      <Pagination {...result} params={{}} />
    </>
  );
}
