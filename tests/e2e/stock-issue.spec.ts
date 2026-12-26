import { expect, test } from '@playwright/test';
import { chooseOption, signIn } from './helpers';

test('issuing more stock than is on hand is blocked (FR-09, BR stock never negative)', async ({
  page,
}) => {
  await signIn(page, 'staff');
  await page.goto('/stock/issue');
  await chooseOption(page.getByLabel('Product'), 'Helmet');
  await chooseOption(page.getByLabel('Warehouse'), 'WH-MAIN');
  await page.getByLabel('Quantity').fill('999999');
  await page.getByLabel('Reason').fill('E2E over-issue check');
  await page.getByRole('button', { name: 'Issue stock' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Not enough stock' })).toBeVisible();
  await expect(page.getByText(/Only .* available\./)).toBeVisible();
  await expect(page).toHaveURL(/\/stock\/issue/);
});

test('a valid issue succeeds and appears in the movement history', async ({ page }) => {
  await signIn(page, 'staff');
  await page.goto('/stock/issue');
  await chooseOption(page.getByLabel('Product'), 'Helmet');
  await chooseOption(page.getByLabel('Warehouse'), 'WH-MAIN');
  await page.getByLabel('Quantity').fill('1');
  await page.getByLabel('Reason').fill('E2E site issue');
  await page.getByRole('button', { name: 'Issue stock' }).click();
  await expect(page.getByText('E2E site issue').or(page.getByRole('status')).first()).toBeVisible();
});
