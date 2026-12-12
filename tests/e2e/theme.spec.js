'use strict';

const { test, expect } = require('@playwright/test');

const EXPECTED_GROUPS = ["Ren's Courses", 'UP', 'GitHub', 'Community'];
const EXPECTED_THEME_COUNT = 17;

async function selectDesktopTheme(page, themeName) {
  await page.locator('#theme-switcher-btn').click();
  await expect(page.locator('#theme-switcher-menu')).toBeVisible();
  await page.locator(`#theme-switcher-menu [data-theme-option="${themeName}"]`).click();
}

test.describe('Multi-Theme Palette Switcher (B-047 / B-081)', () => {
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

  test('renders compact Palette icon button and grouped popover with 4 groups and 17 themes', async ({ page }) => {
    const trigger = page.locator('#theme-switcher-btn');
    const menu = page.locator('#theme-switcher-menu');

    await expect(trigger).toBeVisible();
    await expect(trigger).toHaveAttribute('aria-label', 'Color theme');
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await expect(trigger).toHaveAttribute('title', "Color theme: Ren's Courses Dark");
    await expect(menu).toBeHidden();

    await trigger.click();
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect(menu).toBeVisible();

    const groups = await menu.locator('[data-theme-group]').evaluateAll(els =>
      els.map(el => el.getAttribute('data-theme-group'))
    );
    expect(groups).toEqual(EXPECTED_GROUPS);

    const optionCount = await menu.locator('[data-theme-option]').count();
    expect(optionCount).toBe(EXPECTED_THEME_COUNT);

    const activeOption = menu.locator('[data-theme-option][aria-checked="true"]');
    await expect(activeOption).toHaveCount(1);
    await expect(activeOption).toHaveAttribute('data-theme-option', 'rens-courses-dark');

    // Escape closes popover and restores focus to trigger.
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  // ── Selection & sync ────────────────────────────────────────────────────────

  test('selecting a light theme updates data-theme, localStorage, Prism, and theme-color', async ({ page }) => {
    await selectDesktopTheme(page, 'upv-light');

    await expect(page.locator('html')).toHaveAttribute('data-theme', 'upv-light');
    await expect(page.locator('#theme-switcher-menu')).toBeHidden();
    await expect(page.locator('#theme-switcher-btn')).toHaveAttribute('title', 'Color theme: UPV Light');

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
      await selectDesktopTheme(page, sample.theme);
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
    await selectDesktopTheme(page, 'catppuccin-mocha');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'catppuccin-mocha');

    await page.reload();
    await page.waitForLoadState('load');

    await expect(page.locator('html')).toHaveAttribute('data-theme', 'catppuccin-mocha');
    await expect(page.locator('#theme-switcher-btn')).toHaveAttribute('title', 'Color theme: Catppuccin Mocha');
    await expect(page.locator('#theme-switcher-menu [data-theme-option="catppuccin-mocha"]')).toHaveAttribute('aria-checked', 'true');
  });

  test('migrates legacy "light" in localStorage to "rens-courses-light" on reload', async ({ page }) => {
    await page.evaluate(() => localStorage.setItem('user-theme', 'light'));
    await page.reload();
    await page.waitForLoadState('load');

    await expect(page.locator('html')).toHaveAttribute('data-theme', 'rens-courses-light');
    const stored = await page.evaluate(() => localStorage.getItem('user-theme'));
    expect(stored).toBe('rens-courses-light');
  });

  test('mobile Palette switcher has >= 44px touch targets and zero horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.locator('#toggle-button').click();

    const mobileTrigger = page.locator('#theme-switcher-mobile-btn');
    await expect(mobileTrigger).toBeVisible();

    const triggerBox = await mobileTrigger.boundingBox();
    expect(triggerBox).not.toBeNull();
    expect(triggerBox.height).toBeGreaterThanOrEqual(44);
    expect(triggerBox.width).toBeGreaterThanOrEqual(44);

    await mobileTrigger.click();
    const mobileMenu = page.locator('#theme-switcher-mobile-menu');
    await expect(mobileMenu).toBeVisible();

    const firstOption = mobileMenu.locator('[data-theme-option]').first();
    const optionBox = await firstOption.boundingBox();
    expect(optionBox).not.toBeNull();
    expect(optionBox.height).toBeGreaterThanOrEqual(44);

    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth);
  });
});
