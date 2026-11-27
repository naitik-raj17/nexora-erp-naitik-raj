import type { NextRequest } from 'next/server';
import { toCsv, type CsvCell } from '@/lib/csv';
import { getCurrentUser } from '@/server/core/auth';
import type { Actor } from '@/server/core/roles';
import { ForbiddenError } from '@/server/errors';
import {
  lowStockExport,
  purchaseOrdersExport,
  stockLevelsExport,
} from '@/server/reporting/reports';

export const dynamic = 'force-dynamic';

const REPORTS = {
  'stock-levels': (actor, sp) =>
    stockLevelsExport(actor, {
      q: sp.get('q') ?? '',
      warehouseId: sp.get('warehouseId') ?? '',
    }),
  'purchase-orders': (actor, sp) =>
    purchaseOrdersExport(actor, {
      q: sp.get('q') ?? '',
      status: sp.get('status') ?? '',
      vendorId: sp.get('vendorId') ?? '',
      mine: sp.get('mine') === '1',
    }),
  'low-stock': (actor) => lowStockExport(actor),
} satisfies Record<
  string,
  (actor: Actor, sp: URLSearchParams) => Promise<{ headers: string[]; rows: CsvCell[][] }>
>;

/** FR-17: CSV export of the stock levels, PO list and low-stock report, with the page's filters. */
export async function GET(req: NextRequest, ctx: { params: Promise<{ report: string }> }) {
  const actor = await getCurrentUser();
  if (!actor) return new Response('Sign in required.', { status: 401 });
  const { report } = await ctx.params;
  if (!Object.hasOwn(REPORTS, report)) return new Response('Unknown report.', { status: 404 });

  try {
    const { headers, rows } = await REPORTS[report as keyof typeof REPORTS](
      actor,
      req.nextUrl.searchParams,
    );
    const date = new Date().toISOString().slice(0, 10);
    // BOM so Excel opens UTF-8 names correctly.
    return new Response('﻿' + toCsv(headers, rows), {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${report}-${date}.csv"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (e) {
    if (e instanceof ForbiddenError) return new Response(e.message, { status: 403 });
    throw e;
  }
}
