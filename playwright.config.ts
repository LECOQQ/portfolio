import { defineConfig, devices } from '@playwright/test'

// Its own port, so the journeys never land on another running dev server.
const devPort = process.env.E2E_PORT ?? '3012'
const baseURL = `http://127.0.0.1:${devPort}`

export default defineConfig({
  testDir: './tests/e2e',
  // next dev compiles each route on its first visit: give it time.
  expect: { timeout: 15_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  ...(process.env.CI ? { workers: 1 } : {}),
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
  ],
  use: {
    baseURL,
    trace: 'on-first-retry',
    headless: true,
    video: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: `pnpm run dev -H 127.0.0.1 -p ${devPort}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    // The first compilation of next dev can take a while on a busy host.
    timeout: 180_000,
  },
})
