import { defineConfig, devices } from '@playwright/test';

// End-to-end tests run the production build against a separate, freshly seeded database.
const E2E_DATABASE_URL =
  process.env.E2E_DATABASE_URL ??
  'postgresql://nexora:nexora@localhost:5432/nexora_e2e?schema=public';
const PORT = 3100;

export default defineConfig({
  testDir: 'tests/e2e',
  globalSetup: './tests/e2e/global-setup.ts',
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `node_modules/.bin/next build && node_modules/.bin/next start -p ${PORT}`,
    url: `http://localhost:${PORT}/sign-in`,
    timeout: 240_000,
    reuseExistingServer: !process.env.CI,
    env: {
      DATABASE_URL: E2E_DATABASE_URL,
      SESSION_SECRET: process.env.SESSION_SECRET ?? 'e2e-only-session-secret-at-least-32-chars',
      APP_URL: `http://localhost:${PORT}`,
    },
  },
});
