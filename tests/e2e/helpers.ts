import { expect, type Locator, type Page } from '@playwright/test';

export const DEMO_PASSWORD = 'Nexora@2026';

export async function signIn(page: Page, who: 'admin' | 'manager' | 'staff') {
  await page.goto('/sign-in');
  await page.getByLabel('Email').fill(`${who}@nexora.test`);
  await page.getByLabel('Password').fill(DEMO_PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

export async function signOut(page: Page) {
  await page.context().clearCookies();
}

/** Selects the first option whose text contains `text` (option labels carry SKUs and codes). */
export async function chooseOption(select: Locator, text: string) {
  const value = await select.locator('option', { hasText: text }).first().getAttribute('value');
  if (!value) throw new Error(`No option containing "${text}"`);
  await select.selectOption(value);
}
