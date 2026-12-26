import { expect, test } from '@playwright/test';
import { chooseOption, signIn } from './helpers';

test('procure-to-stock with a partial receipt (FR-08 to FR-12)', async ({ page }) => {
  // Staff raises a PO and submits it for approval.
  await signIn(page, 'staff');
  await page.goto('/purchase-orders/new');
  await page.getByLabel('Vendor').selectOption({ index: 1 });
  await chooseOption(page.getByLabel('Deliver to'), 'WH-MAIN');
  await chooseOption(page.getByLabel('Line 1 product'), 'Helmet');
  await page.getByLabel('Line 1 quantity').fill('10');
  await page.getByLabel('Line 1 unit price').fill('250');
  await page.getByRole('button', { name: 'Save and submit for approval' }).click();
  await expect(page).toHaveURL(/\/purchase-orders\/[0-9a-f-]{36}$/);
  await expect(page.getByText('Submitted').first()).toBeVisible();
  const poUrl = page.url();

  // Staff cannot approve.
  await expect(page.getByRole('button', { name: 'Approve' })).toHaveCount(0);

  // Manager approves.
  await page.context().clearCookies();
  await signIn(page, 'manager');
  await page.goto(poUrl);
  await page.getByRole('button', { name: 'Approve' }).click();
  await expect(page.getByText('Approved').first()).toBeVisible();

  // Staff receives 4 of 10.
  await page.context().clearCookies();
  await signIn(page, 'staff');
  await page.goto(poUrl);
  await page.getByRole('link', { name: 'Receive goods' }).click();
  await page.getByLabel(/Receive now: .*Helmet/).fill('4');
  await page.getByRole('button', { name: 'Record receipt' }).click();
  await expect(page).toHaveURL(poUrl);
  await expect(page.getByText('Partially received').first()).toBeVisible();

  // The rest arrives later: the PO closes as received.
  await page.getByRole('link', { name: 'Receive goods' }).click();
  await expect(page.getByLabel(/Receive now: .*Helmet/)).toHaveValue('6');
  await page.getByRole('button', { name: 'Record receipt' }).click();
  await expect(page).toHaveURL(poUrl);
  await expect(page.getByText('Received', { exact: true }).first()).toBeVisible();
  await expect(page.getByRole('link', { name: 'Receive goods' })).toHaveCount(0);
});

test('a receipt larger than the outstanding quantity is refused', async ({ page }) => {
  await signIn(page, 'manager');
  await page.goto('/purchase-orders?status=APPROVED');
  const first = page.locator('a[href^="/purchase-orders/"]').filter({ hasText: /^PO-/ }).first();
  test.skip((await first.count()) === 0, 'seed has no approved PO');
  await first.click();
  await page.getByRole('link', { name: 'Receive goods' }).click();
  await page
    .getByRole('textbox', { name: /Receive now/ })
    .first()
    .fill('999999');
  await page.getByRole('button', { name: 'Record receipt' }).click();
  await expect(page).toHaveURL(/\/receive$/);
  await expect(page.locator('.text-destructive').first()).toBeVisible();
});
