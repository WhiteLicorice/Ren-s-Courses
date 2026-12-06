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
    // The h1 is the glitch/welcome heading; brand is a <div> inside #main-navbar.
    const brand = page.locator('#main-navbar').getByText("Ren's Courses");
    await expect(brand).toBeVisible();
  });

  test('glitch text element exists with correct data-text attribute', async ({ page }) => {
    const glitch = page.locator('.glitch-target');
    await expect(glitch).toBeVisible();
    const dataText = await glitch.getAttribute('data-text');
    expect(dataText).toContain('Welcome_Traveler');
  });

  test('lead paragraph is visible and non-empty', async ({ page }) => {
    // Lead paragraph has class text-text-dim; it describes the LMS purpose.
    const lead = page.locator('p.text-text-dim').first();
    await expect(lead).toBeVisible();
    const text = await lead.textContent();
    expect(text && text.trim().length).toBeGreaterThan(0);
  });

  // ── Course filter chips ─────────────────────────────────────────────────────

  test('course filter chips are rendered', async ({ page }) => {
    // Chips are injected by Blazor SSR from available course tags.
    const chips = page.locator('.course-filter-chip');
    await expect(chips.first()).toBeVisible();
    expect(await chips.count()).toBeGreaterThan(0);
  });

  test('each chip carries a data-tag attribute', async ({ page }) => {
    const firstChip = page.locator('.course-filter-chip').first();
    const tag = await firstChip.getAttribute('data-tag');
    expect(tag && tag.length).toBeGreaterThan(0);
  });

  // ── Filter interaction ──────────────────────────────────────────────────────

  test('clicking a chip activates it and reveals the clear button', async ({ page }) => {
    const chips = page.locator('.course-filter-chip');
    const firstChip = chips.first();
    await firstChip.click();

    // course-filter.js adds bg-accent-dim to the active chip.
    await page.waitForFunction(
      () => document.querySelector('.course-filter-chip.bg-accent-dim') !== null
    );

    // The clear button (initially display:none) must become visible.
    const clearBtn = page.locator('#course-filter-clear');
    await expect(clearBtn).toBeVisible();
  });

  test('clicking the clear button resets all filters', async ({ page }) => {
    const chips = page.locator('.course-filter-chip');
    // Activate a filter first.
    await chips.first().click();
    await page.waitForFunction(
      () => {
        const btn = document.getElementById('course-filter-clear');
        return btn && btn.style.display !== 'none';
      }
    );

    await page.locator('#course-filter-clear').click();

    // Clear button must be hidden again after clearing.
    await page.waitForFunction(
      () => {
        const btn = document.getElementById('course-filter-clear');
        return btn && btn.style.display === 'none';
      }
    );
    await expect(page.locator('#course-filter-clear')).not.toBeVisible();
  });

  test('clicking an active chip a second time deactivates it', async ({ page }) => {
    const chips = page.locator('.course-filter-chip');
    const firstChip = chips.first();

    // Activate.
    await firstChip.click();
    await page.waitForFunction(
      () => document.querySelector('.course-filter-chip.bg-accent-dim') !== null
    );

    // Deactivate.
    await firstChip.click();
    await page.waitForFunction(
      () => document.querySelector('.course-filter-chip.bg-accent-dim') === null
    );

    await expect(page.locator('#course-filter-clear')).not.toBeVisible();
  });

  test('active filter hides non-matching post cards', async ({ page }) => {
    const chips = page.locator('.course-filter-chip');
    const posts = page.locator('[data-course-tags]');

    // Guard the fixture: the case needs posts from more than one course.
    expect(await chips.count()).toBeGreaterThan(1);

    const firstChip = chips.first();
    const filteredTag = await firstChip.getAttribute('data-tag');
    await firstChip.click();

    await page.waitForFunction(
      () => document.querySelector('.course-filter-chip.bg-accent-dim') !== null
    );

    // Every visible post must include the active tag.
    const allPosts = await posts.all();
    for (const post of allPosts) {
      const tags = await post.getAttribute('data-course-tags');
      const tagList = (tags || '').toLowerCase().split(' ');
      const isVisible = await post.isVisible();

      if (isVisible) {
        expect(tagList).toContain(filteredTag.toLowerCase());
      }
    }
  });

  // ── Material type filter ────────────────────────────────────────────────────

  test('material type chips come from visible titles', async ({ page }) => {
    const types = await page.locator('.material-type-chip').evaluateAll(buttons =>
      buttons.map(button => button.getAttribute('data-type'))
    );
    expect(types).toContain('lab');
    expect(types).toContain('lec');
    await expect(page.locator('.material-type-chip[data-type="all"]')).toHaveCount(0);
  });

  test('Lab shows only laboratory cards', async ({ page }) => {
    await page.locator('.material-type-chip[data-type="lab"]').click();
    await expect(page.locator('.material-type-chip[data-type="lab"]'))
      .toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#material-type-filter-clear')).toBeVisible();

    expect(await page.locator('article[data-material-type="lab"]:visible').count())
      .toBeGreaterThan(0);
    await expect(page.locator('article[data-material-type="lec"]:visible')).toHaveCount(0);
    await expect(
      page.locator('article[data-course-tags]:not([data-material-type]):visible')
    ).toHaveCount(0);
  });

  test('Lec shows only lecture cards', async ({ page }) => {
    await page.locator('.material-type-chip[data-type="lec"]').click();
    await expect(page.locator('.material-type-chip[data-type="lec"]'))
      .toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#material-type-filter-clear')).toBeVisible();

    expect(await page.locator('article[data-material-type="lec"]:visible').count())
      .toBeGreaterThan(0);
    await expect(page.locator('article[data-material-type="lab"]:visible')).toHaveCount(0);
  });

  test('toggling the active type restores every card', async ({ page }) => {
    const labChip = page.locator('.material-type-chip[data-type="lab"]');
    await labChip.click();
    await labChip.click();

    await expect(labChip).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('#material-type-filter-clear')).not.toBeVisible();
    expect(await page.locator('article[data-material-type="lab"]:visible').count())
      .toBeGreaterThan(0);
    expect(await page.locator('article[data-material-type="lec"]:visible').count())
      .toBeGreaterThan(0);
    expect(await page.locator(
      'article[data-course-tags]:not([data-material-type]):visible'
    ).count()).toBeGreaterThan(0);
  });

  test('Show All restores every card', async ({ page }) => {
    await page.locator('.material-type-chip[data-type="lab"]').click();
    await page.locator('#material-type-filter-clear').click();

    await expect(page.locator('.material-type-chip[data-type="lab"]'))
      .toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('#material-type-filter-clear')).not.toBeVisible();
    expect(await page.locator('article[data-material-type="lab"]:visible').count())
      .toBeGreaterThan(0);
    expect(await page.locator('article[data-material-type="lec"]:visible').count())
      .toBeGreaterThan(0);
  });

  test('course and type filters combine', async ({ page }) => {
    await page.locator('.course-filter-chip[data-tag="fixture-course-a"]').click();
    await page.locator('.material-type-chip[data-type="lab"]').click();

    const visible = page.locator('article[data-course-tags]:visible');
    expect(await visible.count()).toBeGreaterThan(0);
    for (const card of await visible.all()) {
      expect(await card.getAttribute('data-course-tags')).toContain('fixture-course-a');
      expect(await card.getAttribute('data-material-type')).toBe('lab');
    }
  });

  test('type selection survives a reload', async ({ page }) => {
    await page.locator('.material-type-chip[data-type="lec"]').click();
    await page.reload();
    await page.waitForLoadState('load');

    await expect(page.locator('.material-type-chip[data-type="lec"]'))
      .toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('article[data-material-type="lab"]:visible')).toHaveCount(0);
  });
});
