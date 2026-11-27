import { Button } from '@/components/ui/button';

/** FR-17: downloads the report as CSV with the page's current filters. A plain link, so no JS needed. */
export function ExportButton({
  report,
  params = {},
}: {
  report: 'stock-levels' | 'purchase-orders' | 'low-stock';
  params?: Record<string, string>;
}) {
  const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString();
  return (
    <Button asChild variant="outline">
      <a href={`/api/export/${report}${qs ? `?${qs}` : ''}`} download>
        Export CSV
      </a>
    </Button>
  );
}
