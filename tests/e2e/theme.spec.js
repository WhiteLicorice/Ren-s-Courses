'use strict';

const { test, expect } = require('@playwright/test');

const EXPECTED_GROUPS = ["Ren's Courses", 'UP', 'GitHub', 'Community'];
const EXPECTED_THEME_COUNT = 17;

test.describe('Multi-Theme Switcher (B-047)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('load');
    await page.waitForFunction(() => typeof window.switchPrismTheme === 'function');
  });

  // ── Initial state ───────────────────────────────────────────────────────────

  test('defaults to rens-courses-dark when localStorage is empty', async ({ page }) => {
    const theme = await page.locator('html').getAttribute('data-theme');
    expect(theme).toBe('rens-courses-dark');

    const prismHref = await page.locator('#prism-theme-link').getAttribute('href');
    expect(prismHref).toContain('prism-dark.css');

    const metaColor = await page.locator('meta[name="theme-color"]').getAttribute('content');
    expect(metaColor).toBe('#0d1117');
  });

  test('renders grouped #theme-select with 4 optgroups and 17 themes', async ({ page }) => {
    const select = page.locator('#theme-select');
    await expect(select).toBeVisible();
    await expect(select).toHaveValue('rens-courses-dark');

    const groups = await select.locator('optgroup').evaluateAll(els =>
      els.map(el => el.getAttribute('label'))
    );
    expect(groups).toEqual(EXPECTED_GROUPS);

    const optionCount = await select.locator('option').count();
    expect(optionCount).toBe(EXPECTED_THEME_COUNT);
  });

  // ── Selection & sync ────────────────────────────────────────────────────────

  test('selecting a light theme updates data-theme, localStorage, Prism, and theme-color', async ({ page }) => {
    const select = page.locator('#theme-select');
    await select.selectOption('upv-light');

    await expect(page.locator('html')).toHaveAttribute('data-theme', 'upv-light');

    const stored = await page.evaluate(() => localStorage.getItem('user-theme'));
    expect(stored).toBe('upv-light');

    const prismHref = await page.locator('#prism-theme-link').getAttribute('href');
    expect(prismHref).toContain('prism-light.css');

    const metaColor = await page.locator('meta[name="theme-color"]').getAttribute('content');
    expect(metaColor).toBe('#f7f3ee');
  });

  test('semantic tokens resolve cleanly across light and dark themes', async ({ page }) => {
    const samples = [
      { theme: 'rens-courses-dark', bgBase: '#0d1117', surfaceHover: '#21262d' },
      { theme: 'rens-courses-light', bgBase: '#ffffff', surfaceHover: '#eaeef2' },
      { theme: 'nord', bgBase: '#2e3440', surfaceHover: '#434c5e' },
      { theme: 'sofia-light', bgBase: '#fbf2ef', surfaceHover: '#f4e2dc' },
    ];

    for (const sample of samples) {
      await page.locator('#theme-select').selectOption(sample.theme);
      await expect(page.locator('html')).toHaveAttribute('data-theme', sample.theme);

      const values = await page.evaluate(() => {
        const styles = getComputedStyle(document.documentElement);
        return {
          bgBase: styles.getPropertyValue('--bg-base').trim(),
          surfaceHover: styles.getPropertyValue('--surface-hover').trim(),
        };
      });

      expect(values).toEqual({
        bgBase: sample.bgBase,
        surfaceHover: sample.surfaceHover,
      });
    }
  });

  // ── Persistence & legacy migration ──────────────────────────────────────────

  test('persisted theme is restored on reload', async ({ page }) => {
    await page.locator('#theme-select').selectOption('catppuccin-mocha');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'catppuccin-mocha');

    await page.reload();
    await page.waitForLoadState('load');

    await expect(page.locator('html')).toHaveAttribute('data-theme', 'catppuccin-mocha');
    await expect(page.locator('#theme-select')).toHaveValue('catppuccin-mocha');
  });

  test('migrates legacy "light" in localStorage to "rens-courses-light" on reload', async ({ page }) => {
    await page.evaluate(() => localStorage.setItem('user-theme', 'light'));
    await page.reload();
    await page.waitForLoadState('load');

    await expect(page.locator('html')).toHaveAttribute('data-theme', 'rens-courses-light');
    const stored = await page.evaluate(() => localStorage.getItem('user-theme'));
    expect(stored).toBe('rens-courses-light');
  });

  test('mobile switcher has >= 44px touch target height', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('#toggle-button').click();

    const mobileSelect = page.locator('#theme-select-mobile');
    await expect(mobileSelect).toBeVisible();

    const box = await mobileSelect.boundingBox();
    expect(box).not.toBeNull();
    expect(box.height).toBeGreaterThanOrEqual(44);
  });
});
