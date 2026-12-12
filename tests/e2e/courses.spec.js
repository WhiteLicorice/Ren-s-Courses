// @ts-check
'use strict';

const { test, expect } = require('@playwright/test');
const { COURSE, OTHER_COURSE } = require('../fixtures/site/routes');

// ── Courses catalog (/courses) ───────────────────────────────────────────────

test.describe('Courses Catalog (/courses)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/courses');
    await page.waitForLoadState('load');
  });

  test('renders all fixture courses with descriptions and clickable detail links', async ({ page }) => {
    const cardA = page.locator(`article[data-course-card="${COURSE}"]`);
    const cardB = page.locator(`article[data-course-card="${OTHER_COURSE}"]`);

    await expect(cardA).toBeVisible();
    await expect(cardB).toBeVisible();

    await expect(cardA).toContainText('FIX 101');
    await expect(cardA.locator('[data-course-description]')).toContainText(
      'Synthetic introductory systems course'
    );
    await expect(cardA.locator(`a[href="courses/${COURSE}"]`)).toBeVisible();

    await expect(cardB).toContainText('FIX 102');
    await expect(cardB.locator('[data-course-description]')).toContainText(
      'Synthetic algorithms course'
    );
    await expect(cardB.locator(`a[href="courses/${OTHER_COURSE}"]`)).toBeVisible();
  });

  test('clicking a course card navigates to /courses/fixture-course-a', async ({ page }) => {
    const detailLink = page.locator(`article[data-course-card="${COURSE}"] a[href="courses/${COURSE}"]`);
    await expect(detailLink).toBeVisible();

    await detailLink.click();
    await page.waitForURL(new RegExp(`/courses/${COURSE}/?$`));
    expect(page.url()).toContain(`/courses/${COURSE}`);
  });
});

test.describe('Courses Catalog Desktop Layout (/courses)', () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  test('renders 2-column grid side by side with zero horizontal overflow', async ({ page }) => {
    await page.goto('/courses');
    await page.waitForLoadState('load');

    const grid = page.locator('[data-courses-grid]');
    await expect(grid).toBeVisible();

    const cardA = page.locator(`article[data-course-card="${COURSE}"]`);
    const cardB = page.locator(`article[data-course-card="${OTHER_COURSE}"]`);
    const boxA = await cardA.boundingBox();
    const boxB = await cardB.boundingBox();

    expect(boxA).not.toBeNull();
    expect(boxB).not.toBeNull();
    // md:grid-cols-2 places the two cards side by side on the same row.
    expect(boxB.x).toBeGreaterThan(boxA.x + boxA.width - 1);
    expect(Math.abs(boxB.y - boxA.y)).toBeLessThan(10);

    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth);
  });
});

test.describe('Courses Catalog Mobile Layout (/courses) @mobile', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test('renders single-column stack with zero overflow and >= 44px tap targets @mobile', async ({ page }) => {
    await page.goto('/courses');
    await page.waitForLoadState('load');

    const cardA = page.locator(`article[data-course-card="${COURSE}"]`);
    const cardB = page.locator(`article[data-course-card="${OTHER_COURSE}"]`);
    const boxA = await cardA.boundingBox();
    const boxB = await cardB.boundingBox();

    expect(boxA).not.toBeNull();
    expect(boxB).not.toBeNull();
    // grid-cols-1 stacks cards vertically at 375px.
    expect(boxB.y).toBeGreaterThan(boxA.y + boxA.height - 1);
    expect(Math.abs(boxB.x - boxA.x)).toBeLessThan(10);

    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth);

    const detailLinks = page.locator('[data-courses-grid] a[href^="courses/"]');
    const count = await detailLinks.count();
    expect(count).toBeGreaterThanOrEqual(2);
    for (let i = 0; i < count; i += 1) {
      const linkBox = await detailLinks.nth(i).boundingBox();
      expect(linkBox && linkBox.height).toBeGreaterThanOrEqual(44);
    }
  });
});

// ── Course detail page (/courses/fixture-course-a) ───────────────────────────

test.describe('Course Detail Page (/courses/fixture-course-a)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`/courses/${COURSE}`);
    await page.waitForLoadState('load');
  });

  test('displays back-link, description, prerequisites, material count, schedule/venue, and working materials CTA', async ({ page }) => {
    const backLink = page.getByRole('link', { name: 'All Courses', exact: true });
    await expect(backLink).toBeVisible();
    await expect(backLink).toHaveAttribute('href', 'courses');

    const description = page.locator('[data-course-description]');
    await expect(description).toBeVisible();
    await expect(description).toContainText('Synthetic introductory systems course');

    const prerequisites = page.locator('[data-course-prerequisites]');
    await expect(prerequisites).toBeVisible();
    await expect(prerequisites).toContainText('FIX 10');
    await expect(prerequisites).toContainText('Foundations of Synthetic Computing');

    const materialCount = page.locator('[data-course-materials-count]');
    await expect(materialCount).toBeVisible();
    await expect(materialCount).toContainText(/\d+\s+materials?/);

    const scheduleVenue = page.locator('section[data-course-detail] dl');
    await expect(scheduleVenue).toBeVisible();
    await expect(scheduleVenue).toContainText('Schedule');
    await expect(scheduleVenue).toContainText('Venue');

    const materialsLink = page.locator(`section[data-course-detail] a[href="materials/${COURSE}"]`);
    await expect(materialsLink).toBeVisible();
    await expect(materialsLink).toContainText(/View (all )?materials/);

    await materialsLink.click();
    await page.waitForURL(new RegExp(`/materials/${COURSE}/?$`));
    expect(page.url()).toContain(`/materials/${COURSE}`);
  });
});

test.describe('Course Detail Desktop Layout (/courses/fixture-course-a)', () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  test('has zero horizontal overflow at 1280px', async ({ page }) => {
    await page.goto(`/courses/${COURSE}`);
    await page.waitForLoadState('load');

    await expect(page.locator('section[data-course-detail]')).toBeVisible();

    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth);
  });
});

test.describe('Course Detail Mobile Layout (/courses/fixture-course-a) @mobile', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test('has zero horizontal overflow and >= 44px tap targets on back-link and materials CTA @mobile', async ({ page }) => {
    await page.goto(`/courses/${COURSE}`);
    await page.waitForLoadState('load');

    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth);

    const backLink = page.getByRole('link', { name: 'All Courses', exact: true });
    await expect(backLink).toBeVisible();
    const backBox = await backLink.boundingBox();
    expect(backBox && backBox.height).toBeGreaterThanOrEqual(44);

    const materialsLink = page.locator(`section[data-course-detail] a[href="materials/${COURSE}"]`);
    await expect(materialsLink).toBeVisible();
    const ctaBox = await materialsLink.boundingBox();
    expect(ctaBox && ctaBox.height).toBeGreaterThanOrEqual(44);
  });
});

// ── Materials overview parity & separation (/materials/fixture-course-a) ─────

test.describe('Materials Overview Separation (/materials/fixture-course-a)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`/materials/${COURSE}`);
    await page.waitForLoadState('load');
  });

  test('omits course description, prerequisites, and material count from overview', async ({ page }) => {
    const overview = page.locator('[data-course-overview]');
    await expect(overview).toBeVisible();

    await expect(overview).not.toContainText('Synthetic introductory systems course');
    await expect(overview.locator('[data-course-description]')).toHaveCount(0);
    await expect(overview.locator('[data-course-prerequisites]')).toHaveCount(0);
    await expect(page.locator('[data-materials-count]')).toHaveCount(0);
    await expect(page.locator('[data-course-materials-count]')).toHaveCount(0);
  });

  test('Course details link points to and navigates to /courses/fixture-course-a', async ({ page }) => {
    const detailsLink = page.locator(`[data-course-overview] a[href="courses/${COURSE}"]`);
    await expect(detailsLink).toBeVisible();
    await expect(detailsLink).toContainText('Course details');

    await detailsLink.click();
    await page.waitForURL(new RegExp(`/courses/${COURSE}/?$`));
    expect(page.url()).toContain(`/courses/${COURSE}`);
  });
});
