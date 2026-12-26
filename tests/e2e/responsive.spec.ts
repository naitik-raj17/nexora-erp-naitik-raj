import { expect, test } from '@playwright/test';
import { signIn } from './helpers';

// NFR-06: the app works from 768 px wide without sideways scrolling.
test.use({ viewport: { width: 768, height: 1024 } });

const PAGES = [
  '/dashboard',
  '/products',
  '/purchase-orders',
  '/purchase-orders/new',
  '/stock',
  '/stock/issue',
  '/stock/adjust',
  '/reports/low-stock',
  '/audit-log',
];

test('key pages fit a 768 px viewport and every control is labelled', async ({ page }) => {
  await signIn(page, 'manager');
  for (const path of PAGES) {
    await page.goto(path);
    const { overflow, unlabelled } = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      unlabelled: [...document.querySelectorAll('input:not([type=hidden]), select, textarea')]
        .filter((el) => !(el as HTMLInputElement).labels?.length && !el.getAttribute('aria-label'))
        .map((el) => el.getAttribute('name')),
    }));
    expect(overflow, `${path} scrolls sideways`).toBeLessThanOrEqual(0);
    expect(unlabelled, `${path} has unlabelled controls`).toEqual([]);
  }
});
