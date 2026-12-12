// @ts-check
'use strict';

const { test, expect } = require('@playwright/test');

test.describe('Mobile phone viewport gates @mobile', () => {
  test.beforeEach(async ({ context }) => {
    await context.route('**/service-worker.js', route => route.abort());
  });

  const routes = ['/', '/courses/', '/courses/fixture-course-a', '/materials/', '/calendar/', '/projects/', '/bookings/', '/faqs/'];

  for (const route of routes) {
    test(`no horizontal overflow on ${route} @mobile`, async ({ page }) => {
      await page.goto(route, { waitUntil: 'networkidle' });
      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth);
    });
  }

  test('phone context reports hover: none and pointer: coarse @mobile', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    const media = await page.evaluate(() => ({
      hoverNone: window.matchMedia('(hover: none)').matches,
      pointerCoarse: window.matchMedia('(pointer: coarse)').matches,
    }));
    expect(media.hoverNone).toBe(true);
    expect(media.pointerCoarse).toBe(true);
  });

  test('mobile menu opens, exposes grouped theme select, and closes @mobile', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    const menuBtn = page.locator('#toggle-button');
    await expect(menuBtn).toBeVisible();
    await menuBtn.tap();

    const mobileSelect = page.locator('#theme-select-mobile');
    await expect(mobileSelect).toBeVisible();
    const box = await mobileSelect.boundingBox();
    expect(box && box.height).toBeGreaterThanOrEqual(44);

    await page.locator('#close-mobile-menu-button').tap();
    await expect(mobileSelect).toBeHidden();
  });

  test('offline tooltip toggles on tap and dismisses cleanly @mobile', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    const badge = page.locator('#offline-status-badge');
    await expect(badge).toBeVisible();
    const box = await badge.boundingBox();
    expect(box && box.height).toBeGreaterThanOrEqual(44);
    expect(box && box.width).toBeGreaterThanOrEqual(44);

    const tooltip = page.locator('#offline-status-tooltip');
    await badge.tap();
    await expect(badge).toHaveAttribute('aria-expanded', 'true');
    await expect(tooltip).toBeVisible();

    await badge.tap();
    await expect(badge).toHaveAttribute('aria-expanded', 'false');
    await expect(tooltip).toBeHidden();
  });
});
