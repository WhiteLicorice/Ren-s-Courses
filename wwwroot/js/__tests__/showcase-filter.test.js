'use strict';

const { initShowcaseFilter, formatProjectCount } = require('../showcase-filter');

/**
 * Strictly synthetic multi-School-Year showcase fixture with overlapping courses
 * across 3 academic years (2026-2027, 2025-2026, 2024-2025).
 */
const FIXTURE_PROJECTS = [
    {
        id: 'proj-1',
        year: '2026-2027',
        courses: ['fixture-course-a'],
        title: 'Fixture Alpha 2026',
    },
    {
        id: 'proj-2',
        year: '2026-2027',
        courses: ['fixture-course-b'],
        title: 'Fixture Beta 2026',
    },
    {
        id: 'proj-3',
        year: '2026-2027',
        courses: ['fixture-course-c'],
        title: 'Fixture Gamma 2026',
    },
    {
        id: 'proj-4',
        year: '2025-2026',
        courses: ['fixture-course-a'],
        title: 'Fixture Alpha 2025',
    },
    {
        id: 'proj-5',
        year: '2025-2026',
        courses: ['fixture-course-b'],
        title: 'Fixture Beta 2025',
    },
    {
        id: 'proj-6',
        year: '2024-2025',
        courses: ['fixture-course-a'],
        title: 'Fixture Alpha 2024',
    },
    {
        id: 'proj-7',
        year: '2024-2025',
        courses: ['fixture-course-a', 'fixture-course-b'],
        title: 'Fixture Joint 2024',
    },
];

const FIXTURE_YEARS = ['2026-2027', '2025-2026', '2024-2025'];
const FIXTURE_COURSES = ['fixture-course-a', 'fixture-course-b', 'fixture-course-c'];

function buildShowcaseDOM({ initialCourse = '', projects = FIXTURE_PROJECTS } = {}) {
    const yearChipsHTML = [
        `<button type="button" data-showcase-year="all" aria-pressed="true"><span>All Years</span><span data-chip-count>${projects.length}</span></button>`,
        ...FIXTURE_YEARS.map((yr) => {
            const count = projects.filter((p) => p.year === yr).length;
            return `<button type="button" data-showcase-year="${yr}" aria-pressed="false"><span>A.Y. ${yr}</span><span data-chip-count>${count}</span></button>`;
        }),
    ].join('');

    const courseChipsHTML = [
        `<button type="button" data-showcase-course="all" aria-pressed="true"><span>All Courses</span><span data-chip-count>${projects.length}</span></button>`,
        ...FIXTURE_COURSES.map((course) => {
            const count = projects.filter((p) => p.courses.includes(course)).length;
            return `<button type="button" data-showcase-course="${course}" aria-pressed="false"><span>${course}</span><span data-chip-count>${count}</span></button>`;
        }),
    ].join('');

    const sectionsHTML = FIXTURE_YEARS.map((yr) => {
        const items = projects.filter((p) => p.year === yr);
        if (items.length === 0) return '';
        const uniqueCourses = [...new Set(items.flatMap((p) => p.courses))];
        const articlesHTML = items
            .map(
                (p) => `
                <article data-showcase-project data-id="${p.id}" data-year="${p.year}" data-courses="${p.courses.join('|')}">
                    <h3>${p.title}</h3>
                </article>`
            )
            .join('');

        return `
            <details open data-showcase-year-section="${yr}">
                <summary>
                    <span>A.Y. ${yr}</span>
                    <h2 data-showcase-section-courses>${uniqueCourses.join(' · ')}</h2>
                    <span data-showcase-section-count>${formatProjectCount(items.length)}</span>
                </summary>
                <div>${articlesHTML}</div>
            </details>`;
    }).join('');

    document.body.innerHTML = `
        <div id="showcase-root" data-showcase-root data-initial-course="${initialCourse}">
            <div data-showcase-year-chips>${yearChipsHTML}</div>
            <div data-showcase-course-chips>${courseChipsHTML}</div>
            <div>
                <span data-showcase-count aria-live="polite">${formatProjectCount(projects.length)}</span>
                <button type="button" data-showcase-reset>Reset filters</button>
                <button type="button" data-showcase-toggle-all aria-expanded="true">Collapse all</button>
            </div>
            <div data-showcase-sections>
                ${sectionsHTML}
                <div class="hidden" data-showcase-empty hidden>No projects match the selected school year and course filters.</div>
            </div>
        </div>
    `;

    return document.getElementById('showcase-root');
}

function visibleProjectIds() {
    return Array.from(document.querySelectorAll('[data-showcase-project]'))
        .filter((el) => !el.hidden && !el.classList.contains('hidden'))
        .map((el) => el.getAttribute('data-id'));
}

function visibleYears() {
    return Array.from(document.querySelectorAll('[data-showcase-year-section]'))
        .filter((el) => !el.hidden && !el.classList.contains('hidden'))
        .map((el) => el.getAttribute('data-showcase-year-section'));
}

function chipCount(selector) {
    return document.querySelector(`${selector} [data-chip-count]`).textContent;
}

afterEach(() => {
    document.body.innerHTML = '';
});

describe('formatProjectCount', () => {
    test('uses singular for 1 and plural for 0 and >= 2', () => {
        expect(formatProjectCount(0)).toBe('0 projects');
        expect(formatProjectCount(1)).toBe('1 project');
        expect(formatProjectCount(2)).toBe('2 projects');
        expect(formatProjectCount(7)).toBe('7 projects');
    });
});

describe('initShowcaseFilter', () => {
    test('returns null cleanly when no showcase root exists on the page', () => {
        document.body.innerHTML = '<main><p>Other page</p></main>';
        expect(initShowcaseFilter()).toBeNull();
    });

    test('shows all years and projects initially with accurate counts and hidden empty state', () => {
        buildShowcaseDOM();
        initShowcaseFilter();

        expect(visibleProjectIds()).toEqual(['proj-1', 'proj-2', 'proj-3', 'proj-4', 'proj-5', 'proj-6', 'proj-7']);
        expect(visibleYears()).toEqual(['2026-2027', '2025-2026', '2024-2025']);
        expect(document.querySelector('[data-showcase-count]').textContent).toBe('7 projects');
        expect(document.querySelector('[data-showcase-empty]').hidden).toBe(true);
        expect(document.querySelector('[data-showcase-year="all"]').getAttribute('aria-pressed')).toBe('true');
        expect(document.querySelector('[data-showcase-course="all"]').getAttribute('aria-pressed')).toBe('true');
    });

    test('multi-select School Year chips allow toggling 1 or more years simultaneously', () => {
        buildShowcaseDOM();
        initShowcaseFilter();

        const yr2026 = document.querySelector('[data-showcase-year="2026-2027"]');
        const yr2024 = document.querySelector('[data-showcase-year="2024-2025"]');
        const allYears = document.querySelector('[data-showcase-year="all"]');

        // Select 2026-2027
        yr2026.click();
        expect(yr2026.getAttribute('aria-pressed')).toBe('true');
        expect(allYears.getAttribute('aria-pressed')).toBe('false');
        expect(visibleYears()).toEqual(['2026-2027']);
        expect(visibleProjectIds()).toEqual(['proj-1', 'proj-2', 'proj-3']);
        expect(document.querySelector('[data-showcase-count]').textContent).toBe('3 projects');

        // Also select 2024-2025 (multi-select!)
        yr2024.click();
        expect(yr2026.getAttribute('aria-pressed')).toBe('true');
        expect(yr2024.getAttribute('aria-pressed')).toBe('true');
        expect(visibleYears()).toEqual(['2026-2027', '2024-2025']);
        expect(visibleProjectIds()).toEqual(['proj-1', 'proj-2', 'proj-3', 'proj-6', 'proj-7']);
        expect(document.querySelector('[data-showcase-count]').textContent).toBe('5 projects');

        // Toggle 2026-2027 off -> only 2024-2025 remains
        yr2026.click();
        expect(yr2026.getAttribute('aria-pressed')).toBe('false');
        expect(visibleYears()).toEqual(['2024-2025']);
        expect(visibleProjectIds()).toEqual(['proj-6', 'proj-7']);

        // Click All Years -> clears year selection
        allYears.click();
        expect(allYears.getAttribute('aria-pressed')).toBe('true');
        expect(yr2024.getAttribute('aria-pressed')).toBe('false');
        expect(visibleYears()).toEqual(['2026-2027', '2025-2026', '2024-2025']);
    });

    test('multi-select Course chips allow comparing overlapping courses across multiple School Years', () => {
        buildShowcaseDOM();
        initShowcaseFilter();

        const courseA = document.querySelector('[data-showcase-course="fixture-course-a"]');
        const courseC = document.querySelector('[data-showcase-course="fixture-course-c"]');
        const allCourses = document.querySelector('[data-showcase-course="all"]');

        // Filter to fixture-course-a (overlaps all 3 school years)
        courseA.click();
        expect(courseA.getAttribute('aria-pressed')).toBe('true');
        expect(allCourses.getAttribute('aria-pressed')).toBe('false');
        expect(visibleYears()).toEqual(['2026-2027', '2025-2026', '2024-2025']);
        expect(visibleProjectIds()).toEqual(['proj-1', 'proj-4', 'proj-6', 'proj-7']);
        expect(document.querySelector('[data-showcase-count]').textContent).toBe('4 projects');

        // Section counts reflect singular vs plural accurately
        expect(
            document.querySelector('[data-showcase-year-section="2026-2027"] [data-showcase-section-count]').textContent
        ).toBe('1 project');
        expect(
            document.querySelector('[data-showcase-year-section="2024-2025"] [data-showcase-section-count]').textContent
        ).toBe('2 projects');

        // Also toggle fixture-course-c on (multi-select!)
        courseC.click();
        expect(courseA.getAttribute('aria-pressed')).toBe('true');
        expect(courseC.getAttribute('aria-pressed')).toBe('true');
        expect(visibleProjectIds()).toEqual(['proj-1', 'proj-3', 'proj-4', 'proj-6', 'proj-7']);
        expect(document.querySelector('[data-showcase-count]').textContent).toBe('5 projects');

        // Section course summary updates to visible courses
        expect(
            document.querySelector('[data-showcase-year-section="2026-2027"] [data-showcase-section-courses]').textContent
        ).toBe('fixture-course-a · fixture-course-c');
    });

    test('live cross-filtered counts update on Year chips when Course changes and on Course chips when Year changes', () => {
        buildShowcaseDOM();
        initShowcaseFilter();

        // Select fixture-course-c (only exists in 2026-2027: 1 project)
        document.querySelector('[data-showcase-course="fixture-course-c"]').click();
        expect(chipCount('[data-showcase-year="all"]')).toBe('1');
        expect(chipCount('[data-showcase-year="2026-2027"]')).toBe('1');
        expect(chipCount('[data-showcase-year="2025-2026"]')).toBe('0');
        expect(chipCount('[data-showcase-year="2024-2025"]')).toBe('0');

        // Course counts still reflect All Years (unfiltered by year)
        expect(chipCount('[data-showcase-course="all"]')).toBe('7');
        expect(chipCount('[data-showcase-course="fixture-course-a"]')).toBe('4');
        expect(chipCount('[data-showcase-course="fixture-course-b"]')).toBe('3');
        expect(chipCount('[data-showcase-course="fixture-course-c"]')).toBe('1');

        // Now also select 2025-2026 -> Course counts cross-filter to 2025-2026!
        document.querySelector('[data-showcase-year="2025-2026"]').click();
        expect(chipCount('[data-showcase-course="all"]')).toBe('2');
        expect(chipCount('[data-showcase-course="fixture-course-a"]')).toBe('1');
        expect(chipCount('[data-showcase-course="fixture-course-b"]')).toBe('1');
        expect(chipCount('[data-showcase-course="fixture-course-c"]')).toBe('0');
    });

    test('shows empty state when combined School Year and Course filters match zero projects', () => {
        buildShowcaseDOM();
        initShowcaseFilter();

        // 2025-2026 has no fixture-course-c projects
        document.querySelector('[data-showcase-year="2025-2026"]').click();
        document.querySelector('[data-showcase-course="fixture-course-c"]').click();

        expect(visibleProjectIds()).toEqual([]);
        expect(visibleYears()).toEqual([]);
        expect(document.querySelector('[data-showcase-count]').textContent).toBe('0 projects');

        const emptyEl = document.querySelector('[data-showcase-empty]');
        expect(emptyEl.hidden).toBe(false);
        expect(emptyEl.classList.contains('hidden')).toBe(false);
    });

    test('Reset filters clears both School Year and Course selections and hides empty state', () => {
        buildShowcaseDOM();
        initShowcaseFilter();

        document.querySelector('[data-showcase-year="2025-2026"]').click();
        document.querySelector('[data-showcase-course="fixture-course-c"]').click();
        expect(document.querySelector('[data-showcase-empty]').hidden).toBe(false);

        document.querySelector('[data-showcase-reset]').click();

        expect(visibleProjectIds()).toHaveLength(7);
        expect(visibleYears()).toEqual(['2026-2027', '2025-2026', '2024-2025']);
        expect(document.querySelector('[data-showcase-count]').textContent).toBe('7 projects');
        expect(document.querySelector('[data-showcase-empty]').hidden).toBe(true);
        expect(document.querySelector('[data-showcase-year="all"]').getAttribute('aria-pressed')).toBe('true');
        expect(document.querySelector('[data-showcase-course="all"]').getAttribute('aria-pressed')).toBe('true');
    });

    test('Collapse all / Expand all toggles all School Year <details> sections', () => {
        buildShowcaseDOM();
        initShowcaseFilter();

        const toggleBtn = document.querySelector('[data-showcase-toggle-all]');
        const sections = Array.from(document.querySelectorAll('[data-showcase-year-section]'));

        expect(toggleBtn.textContent).toBe('Collapse all');
        expect(toggleBtn.getAttribute('aria-expanded')).toBe('true');
        expect(sections.every((s) => s.open)).toBe(true);

        // Collapse all
        toggleBtn.click();
        expect(toggleBtn.textContent).toBe('Expand all');
        expect(toggleBtn.getAttribute('aria-expanded')).toBe('false');
        expect(sections.every((s) => !s.open)).toBe(true);

        // Expand all
        toggleBtn.click();
        expect(toggleBtn.textContent).toBe('Collapse all');
        expect(toggleBtn.getAttribute('aria-expanded')).toBe('true');
        expect(sections.every((s) => s.open)).toBe(true);
    });

    test('pre-selects course from data-initial-course (case-insensitive) for /projects/{TagName} deep links', () => {
        buildShowcaseDOM({ initialCourse: 'FIXTURE-COURSE-B' });
        const api = initShowcaseFilter();

        expect(api.getSelectedCourses()).toEqual(['fixture-course-b']);
        expect(document.querySelector('[data-showcase-course="fixture-course-b"]').getAttribute('aria-pressed')).toBe('true');
        expect(document.querySelector('[data-showcase-course="all"]').getAttribute('aria-pressed')).toBe('false');
        expect(visibleProjectIds()).toEqual(['proj-2', 'proj-5', 'proj-7']);
        expect(document.querySelector('[data-showcase-count]').textContent).toBe('3 projects');

        // User can still reset to view all courses in-place
        document.querySelector('[data-showcase-reset]').click();
        expect(visibleProjectIds()).toHaveLength(7);
    });

    test('calling initShowcaseFilter twice on the same root is idempotent', () => {
        const root = buildShowcaseDOM();
        const api1 = initShowcaseFilter(root);
        const api2 = initShowcaseFilter(root);
        expect(api2).toBe(api1);

        // Clicking a chip once should toggle it on (not double-toggle it off)
        const yr2026 = document.querySelector('[data-showcase-year="2026-2027"]');
        yr2026.click();
        expect(yr2026.getAttribute('aria-pressed')).toBe('true');
    });

    test('clicking toggle-all when active filters match zero projects does not flip state', () => {
        const root = buildShowcaseDOM();
        initShowcaseFilter(root);

        // Select a year/course combination with zero matching projects
        document.querySelector('[data-showcase-year="2024-2025"]').click();
        document.querySelector('[data-showcase-course="fixture-course-c"]').click();
        expect(visibleProjectIds()).toHaveLength(0);

        const toggleAll = document.querySelector('[data-showcase-toggle-all]');
        const beforeExpanded = toggleAll.getAttribute('aria-expanded');
        const beforeLabel = toggleAll.textContent;
        const sections = Array.from(document.querySelectorAll('[data-showcase-year-section]'));
        const beforeStates = sections.map(s => s.open);

        toggleAll.click();

        expect(toggleAll.getAttribute('aria-expanded')).toBe(beforeExpanded);
        expect(toggleAll.textContent).toBe(beforeLabel);
        expect(sections.map(s => s.open)).toEqual(beforeStates);
    });
});
