'use strict';

const { test, expect } = require('@playwright/test');

test.describe('Home Page (/)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('load');
  });

  // ── Static content ──────────────────────────────────────────────────────────

  test('displays site brand name in the navbar', async ({ page }) => {
    // Site brand lives in the navbar logo link, not in a page-level h1.
    // The h1 is the glitch/welcome heading, and the brand is a <div> inside #main-navbar.
    const brand = page.locator('#main-navbar a').filter({ hasText: "Ren's Courses" }).first();
    await expect(brand).toBeVisible();
  });

  test('glitch text element exists with correct data-text attribute', async ({ page }) => {
    const glitch = page.locator('.glitch-target');
    await expect(glitch).toBeVisible();
    const dataText = await glitch.getAttribute('data-text');
    expect(dataText).toContain('Welcome_Traveler');
  });

  test('lead paragraph displays headless LMS blurb', async ({ page }) => {
    const lead = page.locator('p.text-text-dim').first();
    await expect(lead).toBeVisible();
    await expect(lead).toContainText("Ren's Courses is a headless Learning Management System");
    await expect(lead).not.toContainText('Materials for A.Y.');
  });

  // ── Course filter chips ─────────────────────────────────────────────────────

  test('course filter chips and All Courses chip are rendered with aria-pressed', async ({ page }) => {
    const allChip = page.locator('[data-course-all]');
    await expect(allChip).toBeVisible();
    await expect(allChip).toHaveAttribute('aria-pressed', 'true');

    const chips = page.locator('.course-filter-chip');
    await expect(chips.first()).toBeVisible();
    expect(await chips.count()).toBeGreaterThan(0);
    await expect(chips.first()).toHaveAttribute('aria-pressed', 'false');
  });

  test('each chip carries a data-tag attribute', async ({ page }) => {
    const firstChip = page.locator('.course-filter-chip').first();
    const tag = await firstChip.getAttribute('data-tag');
    expect(tag && tag.length).toBeGreaterThan(0);
  });

  // ── Multi-select filter interaction ─────────────────────────────────────────

  test('clicking a chip activates it and reveals the clear button', async ({ page }) => {
    const firstChip = page.locator('.course-filter-chip').first();
    await firstChip.click();

    await expect(firstChip).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-course-all]')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('#course-filter-clear')).toBeVisible();
  });

  test('clicking All Courses or clear button resets all filters', async ({ page }) => {
    const firstChip = page.locator('.course-filter-chip').first();
    await firstChip.click();
    await expect(page.locator('#course-filter-clear')).toBeVisible();

    await page.locator('#course-filter-clear').click();

    await expect(firstChip).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('[data-course-all]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#course-filter-clear')).not.toBeVisible();
  });

  test('clicking the last active chip falls back to All Courses', async ({ page }) => {
    const firstChip = page.locator('.course-filter-chip').first();

    // Activate.
    await firstChip.click();
    await expect(firstChip).toHaveAttribute('aria-pressed', 'true');

    // Deactivate last active chip.
    await firstChip.click();
    await expect(firstChip).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('[data-course-all]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#course-filter-clear')).not.toBeVisible();
  });

  test('multi-select toggling two courses shows union of matching materials', async ({ page }) => {
    const chips = page.locator('.course-filter-chip');
    expect(await chips.count()).toBeGreaterThan(1);

    const firstChip = chips.nth(0);
    const secondChip = chips.nth(1);
    const firstTag = (await firstChip.getAttribute('data-tag')).toLowerCase();
    const secondTag = (await secondChip.getAttribute('data-tag')).toLowerCase();

    await firstChip.click();
    await secondChip.click();

    await expect(firstChip).toHaveAttribute('aria-pressed', 'true');
    await expect(secondChip).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-course-all]')).toHaveAttribute('aria-pressed', 'false');

    const visiblePosts = page.locator('article[data-course-tags]');
    const allPosts = await visiblePosts.all();
    let visibleCount = 0;
    for (const post of allPosts) {
      if (await post.isVisible()) {
        visibleCount += 1;
        const tags = (await post.getAttribute('data-course-tags') || '').toLowerCase().split(/\s+/);
        expect(tags.includes(firstTag) || tags.includes(secondTag)).toBe(true);
      }
    }
    expect(visibleCount).toBeGreaterThan(0);
  });

  test('active filter hides non-matching material rows and sections', async ({ page }) => {
    const chips = page.locator('.course-filter-chip');
    const posts = page.locator('[data-course-tags]');

    // Guard the fixture: the case needs posts from more than one course.
    expect(await chips.count()).toBeGreaterThan(1);

    const firstChip = chips.first();
    const filteredTag = await firstChip.getAttribute('data-tag');
    await firstChip.click();

    await expect(firstChip).toHaveAttribute('aria-pressed', 'true');

    // Every visible post must include the active tag, and non-matching posts must be hidden.
    const allPosts = await posts.all();
    let visibleCount = 0;
    let hiddenCount = 0;
    for (const post of allPosts) {
      const tags = await post.getAttribute('data-course-tags');
      const tagList = (tags || '').toLowerCase().split(/\s+/);
      const isVisible = await post.isVisible();

      if (isVisible) {
        visibleCount += 1;
        expect(tagList).toContain(filteredTag.toLowerCase());
      } else {
        hiddenCount += 1;
      }
    }
    expect(visibleCount).toBeGreaterThan(0);
    expect(hiddenCount).toBeGreaterThan(0);
  });

  test('Collapse all / Expand all toggles Moodle-style course sections', async ({ page }) => {
    const toggleBtn = page.locator('[data-materials-toggle-all]');
    const firstSection = page.locator('details[data-course-section]').first();

    await expect(toggleBtn).toBeVisible();
    await expect(toggleBtn).toHaveText('Collapse all');
    expect(await firstSection.evaluate(el => el.open)).toBe(true);

    await toggleBtn.click();
    await expect(toggleBtn).toHaveText('Expand all');
    expect(await firstSection.evaluate(el => el.open)).toBe(false);

    await toggleBtn.click();
    await expect(toggleBtn).toHaveText('Collapse all');
    expect(await firstSection.evaluate(el => el.open)).toBe(true);
  });
});
