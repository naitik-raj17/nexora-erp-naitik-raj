import { expect, test } from '@playwright/test';
import { DEMO_PASSWORD, signIn } from './helpers';

test.describe('sign-in (FR-01, FR-02)', () => {
  test('redirects a signed-out visitor to sign-in', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/sign-in/);
  });

  test('rejects a wrong password without saying which field was wrong', async ({ page }) => {
    await page.goto('/sign-in');
    await page.getByLabel('Email').fill('admin@nexora.test');
    await page.getByLabel('Password').fill('wrong-password');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'incorrect' })).toBeVisible();
    await expect(page).toHaveURL(/\/sign-in/);
  });

  test('signs in each role and lands on the dashboard', async ({ page }) => {
    for (const who of ['admin', 'manager', 'staff'] as const) {
      await page.context().clearCookies();
      await signIn(page, who);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    }
  });

  test('Staff does not see admin-only pages', async ({ page }) => {
    await signIn(page, 'staff');
    await expect(page.getByRole('link', { name: 'Users' })).toHaveCount(0);
    // Admin-only pages send other roles back to the dashboard.
    await page.goto('/users');
    await expect(page).toHaveURL(/\/dashboard/);
  });

  test('demo password constant matches the seed', () => {
    expect(DEMO_PASSWORD).toBe('Nexora@2026');
  });
});

test('responses carry the basic security headers', async ({ request }) => {
  const headers = (await request.get('/sign-in')).headers();
  expect(headers['x-content-type-options']).toBe('nosniff');
  expect(headers['x-frame-options']).toBe('DENY');
  expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
});
