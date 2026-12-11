// @ts-check
'use strict';

const { defineConfig, devices } = require('@playwright/test');

/**
 * Playwright configuration for E2E tests against the pre-built fixture site.
 *
 * Prerequisites before running tests:
 *   npm run build:e2e-site   (generates ./output-e2e/ from tests/fixtures/site)
 *
 * The suite never reads ./output/. That folder holds the real site, built from
 * live content, and no test may depend on a live material.
 *
 * Local run:
 *   npm run test:e2e
 *
 * CI run (Chromium + Firefox):
 *   npx playwright test --project=chromium --project=firefox
 * Windows Edge run:
 *   npx playwright test tests/e2e/edge-cases.spec.js --project=msedge --workers=1
 */
module.exports = defineConfig({
  testDir: './tests/e2e',

  // Run tests within each file in parallel. Files themselves run in parallel too.
  fullyParallel: true,

  // Use Playwright's 30-second default timeout (no global override). Measured
  // on 2026-12-11 after playback tests were removed in B-001: the slowest
  // passing test was the Firefox installed-PWA offline startup check in
  // edge-cases.spec.js at 10.59s, followed by the Firefox eight-diagram
  // palette coverage test in interactive-diagrams.spec.js at 10.30s.

  // Prevent accidentally committed .only calls from silently passing CI.
  forbidOnly: !!process.env.CI,

  // Retry twice in CI to survive transient browser or local asset jitter.
  retries: process.env.CI ? 2 : 0,

  // One worker in CI keeps resource usage predictable.
  //
  // Locally the default is half the cores. Every test context installs the
  // service worker, and each one pre-caches more than 150 routes and assets
  // from the single `npx serve` process. Eight contexts doing that at once
  // starved the server and timed out one random Firefox test per run, a
  // different test each time. Measured on the full suite: 8 workers and 4
  // workers each failed one test, 2 workers passed all 288.
  workers: process.env.CI ? 1 : 2,

  reporter: [
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['list'],
  ],

  use: {
    // Not 8080: a leftover `serve output` there holds the live site, and
    // reuseExistingServer would run the suite against it without a warning.
    baseURL: 'http://localhost:8081',

    // Capture trace on the first retry of a failed test.
    trace: 'on-first-retry',

    // Screenshots only on failure reduce noise.
    screenshot: 'only-on-failure',
  },

  // Serve the pre-built fixture site. Run `npm run build:e2e-site` first.
  webServer: {
    command: 'npx --no-install serve output-e2e --listen 8081 --no-clipboard',
    url: 'http://localhost:8081',
    // Reuse an already-running local server locally, and always start fresh in CI.
    reuseExistingServer: !process.env.CI,
    timeout: 30 * 1000,
    stdout: 'ignore',
    stderr: 'pipe',
  },

  projects: [
    {
      name: 'chromium',
      testIgnore: '**/mobile.spec.js',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      testIgnore: '**/mobile.spec.js',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'mobile-chromium',
      grep: /@mobile/,
      use: { ...devices['Pixel 5'] },
    },
    ...(process.platform === 'win32' ? [{
      name: 'msedge',
      testIgnore: '**/mobile.spec.js',
      use: {
        ...devices['Desktop Chrome'],
        channel: 'msedge',
      },
    }] : []),
  ],
});
