import { defineConfig, devices } from '@playwright/test';
import 'dotenv/config';

const isCI = !!process.env.CI;

/**
 * Projects
 *  - unit       : formula-oracle unit tests (no browser, runs first)
 *  - chromium / firefox / webkit : full browser suite against the live site
 *  - mobile-*   : responsive / smoke subset on emulated phones
 */
export default defineConfig({
  testDir: './tests',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  // live third-party site: keep load modest
  workers: isCI ? 2 : 4,
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
    ['junit', { outputFile: 'results/junit.xml' }],
  ],
  outputDir: 'test-results',
  use: {
    baseURL: process.env.BASE_URL ?? 'https://emicalculator.net',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    acceptDownloads: true,
    locale: 'en-IN',
    timezoneId: 'Asia/Kolkata',
    actionTimeout: 15_000,
    navigationTimeout: 45_000,
  },
  projects: [
    { name: 'unit', testDir: './tests/unit' },
    { name: 'chromium', testDir: './tests/specs', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 720 } } },
    { name: 'firefox', testDir: './tests/specs', use: { ...devices['Desktop Firefox'], viewport: { width: 1280, height: 720 } } },
    { name: 'webkit', testDir: './tests/specs', use: { ...devices['Desktop Safari'], viewport: { width: 1280, height: 720 } } },
    { name: 'mobile-chrome', testDir: './tests/specs', grep: /@smoke|@ui|@mobile/, use: { ...devices['Pixel 7'] } },
    { name: 'mobile-safari', testDir: './tests/specs', grep: /@smoke|@ui|@mobile/, use: { ...devices['iPhone 14'] } },
  ],
});
