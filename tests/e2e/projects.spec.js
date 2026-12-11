'use strict';

const { test, expect } = require('@playwright/test');
const { COURSE, OTHER_COURSE } = require('../fixtures/site/routes');

// ── Unified Showcase (/projects) ─────────────────────────────────────────────

test.describe('Unified Showcase (/projects)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/projects');
    await page.waitForLoadState('load');
  });

  test('renders collapsible School Year sections newest first', async ({ page }) => {
    const sections = page.locator('details[data-showcase-year-section]');
    await expect(sections).toHaveCount(2);

    const years = await sections.evaluateAll((els) =>
      els.map((el) => el.getAttribute('data-showcase-year-section'))
    );
    expect(years).toEqual(['2026-2027', '2025-2026']);

    // Sections are open by default
    const allOpen = await sections.evaluateAll((els) => els.every((el) => el.open));
    expect(allOpen).toBe(true);
  });

  test('supports two-axis multi-select filtering with live cross-filtered counts', async ({ page }) => {
    const countEl = page.locator('[data-showcase-count]');
    await expect(countEl).toHaveText('3 projects');

    // Filter by overlapping course (fixture-course-a spans 2026-2027 and 2025-2026)
    const courseAChip = page.locator(`[data-showcase-course="${COURSE}"]`);
    await courseAChip.click();
    await expect(courseAChip).toHaveAttribute('aria-pressed', 'true');
    await expect(countEl).toHaveText('2 projects');
    await expect(page.locator('[data-showcase-year-section="2026-2027"]')).toBeVisible();
    await expect(page.locator('[data-showcase-year-section="2025-2026"]')).toBeVisible();

    // Year chip counts cross-filter to active course selection
    await expect(page.locator('[data-showcase-year="2026-2027"] [data-chip-count]')).toHaveText('1');
    await expect(page.locator('[data-showcase-year="2025-2026"] [data-chip-count]')).toHaveText('1');

    // Also narrow to 2026-2027 -> singular "1 project"
    const yr2026Chip = page.locator('[data-showcase-year="2026-2027"]');
    await yr2026Chip.click();
    await expect(countEl).toHaveText('1 project');
    await expect(page.locator('[data-showcase-year-section="2025-2026"]')).toBeHidden();

    // Multi-select second year (2025-2026) -> both years visible again
    const yr2025Chip = page.locator('[data-showcase-year="2025-2026"]');
    await yr2025Chip.click();
    await expect(countEl).toHaveText('2 projects');
    await expect(page.locator('[data-showcase-year-section="2025-2026"]')).toBeVisible();
  });

  test('displays empty state for zero-match filter combinations and resets cleanly', async ({ page }) => {
    // 2025-2026 has no fixture-course-b projects
    await page.locator('[data-showcase-year="2025-2026"]').click();
    await page.locator(`[data-showcase-course="${OTHER_COURSE}"]`).click();

    await expect(page.locator('[data-showcase-count]')).toHaveText('0 projects');
    await expect(page.locator('[data-showcase-empty]')).toBeVisible();

    // Reset filters restores all 3 projects
    await page.locator('[data-showcase-reset]').click();
    await expect(page.locator('[data-showcase-count]')).toHaveText('3 projects');
    await expect(page.locator('[data-showcase-empty]')).toBeHidden();
  });

  test('Collapse all / Expand all toggles all School Year sections', async ({ page }) => {
    const toggleBtn = page.locator('[data-showcase-toggle-all]');
    const sections = page.locator('details[data-showcase-year-section]');

    await expect(toggleBtn).toHaveText('Collapse all');
    await toggleBtn.click();

    await expect(toggleBtn).toHaveText('Expand all');
    expect(await sections.evaluateAll((els) => els.every((el) => !el.open))).toBe(true);

    await toggleBtn.click();
    await expect(toggleBtn).toHaveText('Collapse all');
    expect(await sections.evaluateAll((els) => els.every((el) => el.open))).toBe(true);
  });

  test('meets mobile-first ergonomics and accessibility requirements', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });

    // Zero <a> tags nested inside <summary>
    expect(await page.locator('summary a').count()).toBe(0);

    // Documentation and Repository labels stay visible on 390px phone viewport
    const docsLink = page.locator('article[data-showcase-project] a', { hasText: 'Documentation' }).first();
    const repoLink = page.locator('article[data-showcase-project] a', { hasText: 'Repository' }).first();
    await expect(docsLink).toBeVisible();
    await expect(repoLink).toBeVisible();

    // Touch targets >= 44px on phones
    const chipBox = await page.locator('[data-showcase-year="all"]').boundingBox();
    const docsBox = await docsLink.boundingBox();
    expect(chipBox.height).toBeGreaterThanOrEqual(44);
    expect(docsBox.height).toBeGreaterThanOrEqual(44);
  });
});

// ── Deep-linked course showcase (/projects/fixture-course-a) ─────────────────

test.describe('Deep-Linked Course Showcase (/projects/fixture-course-a)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`/projects/${COURSE}`);
    await page.waitForLoadState('load');
  });

  test('pre-selects the deep-linked course filter on load and allows resetting', async ({ page }) => {
    const root = page.locator('[data-showcase-root]');
    await expect(root).toHaveAttribute('data-initial-course', COURSE);

    const courseChip = page.locator(`[data-showcase-course="${COURSE}"]`);
    await expect(courseChip).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-showcase-count]')).toHaveText('2 projects');

    // Resetting reveals all projects across courses in-place
    await page.locator('[data-showcase-reset]').click();
    await expect(page.locator('[data-showcase-count]')).toHaveText('3 projects');
  });
});
