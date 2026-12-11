'use strict';

const fs = require('fs');
const path = require('path');

const source = fs.readFileSync(path.join(__dirname, '../course-filter.js'), 'utf8');

// course-filter.js auto-inits on load. Reset global state between tests by reloading.
function loadScript() {
    // eslint-disable-next-line no-new-func
    new Function(source)();
}

function buildMoodleDOM({ chips = [], sections = [], includeUtilityBar = true } = {}) {
    const totalItems = sections.reduce((sum, s) => sum + s.items.length, 0);

    const allChipHTML = chips.length > 0
        ? `<button type="button" id="course-filter-all" data-course-all aria-pressed="true" class="course-filter-all bg-accent border-accent text-accent-contrast font-semibold"><span>All Courses</span><span data-chip-count class="bg-transparent border border-accent-contrast/40 text-accent-contrast">${totalItems}</span></button>`
        : '';

    const chipHTML = chips.map(tag =>
        `<button type="button" class="course-filter-chip bg-bg-base border-border-muted text-text-main font-medium" data-tag="${tag}" aria-pressed="false"><span>#${tag}</span><span data-chip-count class="bg-surface-hover text-text-dim">0</span></button>`
    ).join('');

    const clearBtn = chips.length > 0
        ? `<button type="button" id="course-filter-clear" style="display:none">Show All</button>`
        : '';

    const utilityHTML = includeUtilityBar
        ? `<div class="utility-bar"><span id="materials-count" data-materials-count>${totalItems} ${totalItems === 1 ? 'material' : 'materials'}</span><button type="button" id="materials-toggle-all" data-materials-toggle-all aria-expanded="true">Collapse all</button></div>`
        : '';

    const sectionsHTML = sections.map(section => `
        <details open data-course-section="${section.key}">
            <summary>
                <span>${section.key}</span>
                <span data-course-section-count>${section.items.length} ${section.items.length === 1 ? 'item' : 'items'}</span>
            </summary>
            <div>
                ${section.items.map(item =>
                    `<article data-course-tags="${item.tags.join(' ')}">${item.label}</article>`
                ).join('')}
            </div>
        </details>
    `).join('');

    const emptyHTML = `<div class="hidden" data-materials-empty hidden>No materials match.</div>`;

    document.body.innerHTML = allChipHTML + chipHTML + clearBtn + utilityHTML + sectionsHTML + emptyHTML;
}

const THREE_COURSE_FIXTURE = {
    chips: ['fixture-course-a', 'fixture-course-b', 'fixture-course-c'],
    sections: [
        {
            key: 'fixture-course-a',
            items: [
                { tags: ['fixture-course-a'], label: 'Fixture A Lecture 1' },
                { tags: ['fixture-course-a'], label: 'Fixture A Lab 1' },
            ],
        },
        {
            key: 'fixture-course-b',
            items: [
                { tags: ['fixture-course-b'], label: 'Fixture B Machine Problem 1' },
            ],
        },
        {
            key: 'fixture-course-c',
            items: [
                { tags: ['fixture-course-c'], label: 'Fixture C Exam Review' },
                { tags: ['fixture-course-c', 'fixture-course-a'], label: 'Fixture Cross-Listed Guide' },
            ],
        },
    ],
};

afterEach(async () => {
    await new Promise(resolve => setTimeout(resolve, 0));
    jest.restoreAllMocks();
    localStorage.clear();
    document.body.innerHTML = '';
});

// ─── initCourseFilter ─────────────────────────────────────────────────────────

describe('initCourseFilter', () => {
    test('restores saved multi-select filter from localStorage on init', () => {
        localStorage.setItem('course-filter', JSON.stringify(['fixture-course-a', 'fixture-course-b']));
        buildMoodleDOM(THREE_COURSE_FIXTURE);
        loadScript();

        expect(document.querySelector('[data-course-all]').getAttribute('aria-pressed')).toBe('false');
        expect(document.querySelector('[data-tag="fixture-course-a"]').getAttribute('aria-pressed')).toBe('true');
        expect(document.querySelector('[data-tag="fixture-course-b"]').getAttribute('aria-pressed')).toBe('true');
        expect(document.querySelector('[data-tag="fixture-course-c"]').getAttribute('aria-pressed')).toBe('false');

        const visibleRows = [...document.querySelectorAll('article[data-course-tags]')]
            .filter(el => el.style.display !== 'none');
        expect(visibleRows.map(el => el.textContent)).toEqual([
            'Fixture A Lecture 1',
            'Fixture A Lab 1',
            'Fixture B Machine Problem 1',
            'Fixture Cross-Listed Guide',
        ]);
        expect(document.querySelector('[data-materials-count]').textContent).toBe('4 materials');
    });

    test('shows all items and sets All Courses aria-pressed=true when no filter is saved', () => {
        buildMoodleDOM(THREE_COURSE_FIXTURE);
        loadScript();

        expect(document.querySelector('[data-course-all]').getAttribute('aria-pressed')).toBe('true');
        document.querySelectorAll('article[data-course-tags]').forEach(el => {
            expect(el.style.display).toBe('');
        });
        document.querySelectorAll('details[data-course-section]').forEach(section => {
            expect(section.style.display).toBe('');
            expect(section.hidden).toBe(false);
        });
        expect(document.querySelector('[data-materials-count]').textContent).toBe('5 materials');
    });
});

// ─── multi-select toggleCourseFilter ──────────────────────────────────────────

describe('toggleCourseFilter', () => {
    beforeEach(() => {
        buildMoodleDOM(THREE_COURSE_FIXTURE);
        loadScript();
    });

    test('toggling a single course hides non-matching items and empty sections with accurate counts', () => {
        window.toggleCourseFilter('fixture-course-b');

        const sectionA = document.querySelector('[data-course-section="fixture-course-a"]');
        const sectionB = document.querySelector('[data-course-section="fixture-course-b"]');
        const sectionC = document.querySelector('[data-course-section="fixture-course-c"]');

        expect(sectionA.style.display).toBe('none');
        expect(sectionA.hidden).toBe(true);
        expect(sectionB.style.display).toBe('');
        expect(sectionB.hidden).toBe(false);
        expect(sectionC.style.display).toBe('none');
        expect(sectionC.hidden).toBe(true);

        expect(sectionB.querySelector('[data-course-section-count]').textContent).toBe('1 item');
        expect(document.querySelector('[data-materials-count]').textContent).toBe('1 material');
        expect(document.querySelector('[data-course-all]').getAttribute('aria-pressed')).toBe('false');
        expect(document.getElementById('course-filter-clear').style.display).toBe('inline-flex');
    });

    test('toggling two courses simultaneously shows the union of matching items and sections', () => {
        window.toggleCourseFilter('fixture-course-a');
        window.toggleCourseFilter('fixture-course-b');

        const chipA = document.querySelector('[data-tag="fixture-course-a"]');
        const chipB = document.querySelector('[data-tag="fixture-course-b"]');
        const chipC = document.querySelector('[data-tag="fixture-course-c"]');

        expect(chipA.getAttribute('aria-pressed')).toBe('true');
        expect(chipB.getAttribute('aria-pressed')).toBe('true');
        expect(chipC.getAttribute('aria-pressed')).toBe('false');
        expect(chipA.classList.contains('bg-accent')).toBe(true);
        expect(chipA.classList.contains('text-accent-contrast')).toBe(true);
        expect(chipB.classList.contains('bg-accent')).toBe(true);
        expect(chipC.classList.contains('bg-accent')).toBe(false);

        const sectionA = document.querySelector('[data-course-section="fixture-course-a"]');
        const sectionB = document.querySelector('[data-course-section="fixture-course-b"]');
        const sectionC = document.querySelector('[data-course-section="fixture-course-c"]');

        expect(sectionA.style.display).toBe('');
        expect(sectionA.querySelector('[data-course-section-count]').textContent).toBe('2 items');
        expect(sectionB.style.display).toBe('');
        expect(sectionB.querySelector('[data-course-section-count]').textContent).toBe('1 item');
        // Section C remains visible with 1 item because of the cross-listed guide tagged fixture-course-a.
        expect(sectionC.style.display).toBe('');
        expect(sectionC.querySelector('[data-course-section-count]').textContent).toBe('1 item');
        expect(document.querySelector('[data-materials-count]').textContent).toBe('4 materials');
    });

    test('turning off the last active course falls back to All Courses', () => {
        window.toggleCourseFilter('fixture-course-a');
        window.toggleCourseFilter('fixture-course-b');

        // Turn off first course so the second stays active.
        window.toggleCourseFilter('fixture-course-a');
        expect(document.querySelector('[data-course-all]').getAttribute('aria-pressed')).toBe('false');
        expect(document.querySelector('[data-tag="fixture-course-b"]').getAttribute('aria-pressed')).toBe('true');

        // Turn off last active course to fall back to All Courses.
        window.toggleCourseFilter('fixture-course-b');
        expect(document.querySelector('[data-course-all]').getAttribute('aria-pressed')).toBe('true');
        expect(document.querySelector('[data-course-all]').classList.contains('bg-accent')).toBe(true);
        expect(document.querySelector('[data-tag="fixture-course-b"]').getAttribute('aria-pressed')).toBe('false');
        expect(document.getElementById('course-filter-clear').style.display).toBe('none');
        expect(document.querySelector('[data-materials-count]').textContent).toBe('5 materials');

        document.querySelectorAll('details[data-course-section]').forEach(section => {
            expect(section.style.display).toBe('');
            expect(section.hidden).toBe(false);
        });
    });

    test('tag comparison is case-insensitive', () => {
        window.toggleCourseFilter('FIXTURE-COURSE-B');

        const chipB = document.querySelector('[data-tag="fixture-course-b"]');
        expect(chipB.getAttribute('aria-pressed')).toBe('true');
        expect(document.querySelector('[data-materials-count]').textContent).toBe('1 material');

        // Toggling off with mixed case works identically.
        window.toggleCourseFilter('Fixture-Course-B');
        expect(chipB.getAttribute('aria-pressed')).toBe('false');
        expect(document.querySelector('[data-course-all]').getAttribute('aria-pressed')).toBe('true');
    });

    test('persists multi-select state to localStorage', () => {
        window.toggleCourseFilter('fixture-course-a');
        window.toggleCourseFilter('fixture-course-c');

        const stored = JSON.parse(localStorage.getItem('course-filter'));
        expect(stored).toEqual(['fixture-course-a', 'fixture-course-c']);
    });

    test('shows empty state when no items match stored filter', () => {
        window.toggleCourseFilter('fixture-course-unknown');

        const emptyEl = document.querySelector('[data-materials-empty]');
        expect(emptyEl.hidden).toBe(false);
        expect(emptyEl.classList.contains('hidden')).toBe(false);
        expect(document.querySelector('[data-materials-count]').textContent).toBe('0 materials');
    });
});

// ─── clearCourseFilter ────────────────────────────────────────────────────────

describe('clearCourseFilter', () => {
    beforeEach(() => {
        buildMoodleDOM(THREE_COURSE_FIXTURE);
        loadScript();
        window.toggleCourseFilter('fixture-course-a');
        window.toggleCourseFilter('fixture-course-b');
    });

    test('resets all courses, restores section counts, and activates All Courses chip', () => {
        window.clearCourseFilter();

        expect(document.querySelector('[data-course-all]').getAttribute('aria-pressed')).toBe('true');
        document.querySelectorAll('.course-filter-chip').forEach(chip => {
            expect(chip.getAttribute('aria-pressed')).toBe('false');
            expect(chip.classList.contains('bg-accent')).toBe(false);
        });
        expect(document.getElementById('course-filter-clear').style.display).toBe('none');
        expect(document.querySelector('[data-materials-count]').textContent).toBe('5 materials');
        expect(JSON.parse(localStorage.getItem('course-filter'))).toEqual([]);
    });
});

// ─── toggleAllCourseSections ──────────────────────────────────────────────────

describe('toggleAllCourseSections', () => {
    test('collapses all open sections and expands them back with aria-expanded sync', () => {
        buildMoodleDOM(THREE_COURSE_FIXTURE);
        loadScript();

        const toggleBtn = document.querySelector('[data-materials-toggle-all]');
        const sections = [...document.querySelectorAll('details[data-course-section]')];

        expect(toggleBtn.textContent).toBe('Collapse all');
        expect(toggleBtn.getAttribute('aria-expanded')).toBe('true');

        window.toggleAllCourseSections();
        sections.forEach(s => expect(s.open).toBe(false));
        expect(toggleBtn.textContent).toBe('Expand all');
        expect(toggleBtn.getAttribute('aria-expanded')).toBe('false');

        window.toggleAllCourseSections();
        sections.forEach(s => expect(s.open).toBe(true));
        expect(toggleBtn.textContent).toBe('Collapse all');
        expect(toggleBtn.getAttribute('aria-expanded')).toBe('true');
    });

    test('works on single-course pages without filter chips', () => {
        buildMoodleDOM({
            chips: [],
            sections: [
                {
                    key: 'Module 1',
                    items: [{ tags: ['fixture-course-a'], label: 'Fixture Lecture' }],
                },
            ],
            includeUtilityBar: true,
        });
        loadScript();

        const section = document.querySelector('details[data-course-section]');
        const toggleBtn = document.querySelector('[data-materials-toggle-all]');

        window.toggleAllCourseSections();
        expect(section.open).toBe(false);
        expect(toggleBtn.textContent).toBe('Expand all');

        window.toggleAllCourseSections();
        expect(section.open).toBe(true);
        expect(toggleBtn.textContent).toBe('Collapse all');
    });
});

// --- umbrella course toggle ---

describe('umbrella course filtering', () => {
    const UMBRELLA_FIXTURE = {
        chips: [
            { tag: 'fixture-124', label: 'FIX 124' },
            { tag: 'fixture-124-lec', label: 'FIX 124 · LEC' },
            { tag: 'fixture-124-lab', label: 'FIX 124 · LAB' },
            { tag: 'fixture-131', label: 'FIX 131' },
            { tag: 'fixture-131-lab', label: 'FIX 131 · LAB' },
        ],
        sections: [
            {
                key: 'fixture-124-lec',
                items: [
                    { tags: ['fixture-124-lec', 'fixture-124'], label: 'FIX 124 Lecture 1' },
                ],
            },
            {
                key: 'fixture-124-lab',
                items: [
                    { tags: ['fixture-124-lab', 'fixture-124'], label: 'FIX 124 Lab 1' },
                ],
            },
            {
                key: 'fixture-131-lab',
                items: [
                    { tags: ['fixture-131-lab', 'fixture-131'], label: 'FIX 131 Lab 1' },
                ],
            },
        ],
    };

    function buildUmbrellaDOM() {
        const totalItems = UMBRELLA_FIXTURE.sections.reduce((sum, s) => sum + s.items.length, 0);
        const allChipHTML = `<button type="button" id="course-filter-all" data-course-all aria-pressed="true" class="course-filter-all bg-accent border-accent text-accent-contrast font-semibold"><span>All Courses</span><span data-chip-count>${totalItems}</span></button>`;
        const chipHTML = UMBRELLA_FIXTURE.chips.map(c =>
            `<button type="button" class="course-filter-chip bg-bg-base border-border-muted text-text-main font-medium" data-tag="${c.tag}" aria-pressed="false"><span>${c.label}</span><span data-chip-count>1</span></button>`
        ).join('');
        const clearBtn = `<button type="button" id="course-filter-clear" style="display:none">Show All</button>`;
        const utilityHTML = `<div class="utility-bar"><span id="materials-count" data-materials-count>${totalItems} materials</span><button type="button" id="materials-toggle-all" data-materials-toggle-all aria-expanded="true">Collapse all</button></div>`;
        const sectionsHTML = UMBRELLA_FIXTURE.sections.map(section => `
            <details open data-course-section="${section.key}">
                <summary>
                    <span>${section.key}</span>
                    <span data-course-section-count>${section.items.length} item</span>
                </summary>
                <div>
                    ${section.items.map(item =>
                        `<article data-course-tags="${item.tags.join(' ')}">${item.label}</article>`
                    ).join('')}
                </div>
            </details>
        `).join('');
        const emptyHTML = `<div class="hidden" data-materials-empty hidden>No materials match.</div>`;
        document.body.innerHTML = allChipHTML + chipHTML + clearBtn + utilityHTML + sectionsHTML + emptyHTML;
    }

    test('selecting umbrella chip shows both lecture and lab items and hides other courses', () => {
        buildUmbrellaDOM();
        loadScript();

        window.toggleCourseFilter('fixture-124');

        const visibleRows = [...document.querySelectorAll('article[data-course-tags]')]
            .filter(el => el.style.display !== 'none' && !el.hidden);
        expect(visibleRows.map(el => el.textContent)).toEqual([
            'FIX 124 Lecture 1',
            'FIX 124 Lab 1',
        ]);

        const section131 = document.querySelector('[data-course-section="fixture-131-lab"]');
        expect(section131.hidden).toBe(true);
        expect(section131.style.display).toBe('none');
        expect(document.querySelector('[data-materials-count]').textContent).toBe('2 materials');
    });

    test('selecting a component chip shows only that component', () => {
        buildUmbrellaDOM();
        loadScript();

        window.toggleCourseFilter('fixture-124-lec');

        const visibleRows = [...document.querySelectorAll('article[data-course-tags]')]
            .filter(el => el.style.display !== 'none' && !el.hidden);
        expect(visibleRows.map(el => el.textContent)).toEqual(['FIX 124 Lecture 1']);
        expect(document.querySelector('[data-course-section="fixture-124-lab"]').hidden).toBe(true);
        expect(document.querySelector('[data-course-section="fixture-131-lab"]').hidden).toBe(true);
        expect(document.querySelector('[data-materials-count]').textContent).toBe('1 material');
    });

    test('umbrella chips omit (All) suffix in rendered markup and component source', () => {
        buildUmbrellaDOM();
        loadScript();

        const umbrellaChip = document.querySelector('[data-tag="fixture-124"]');
        expect(umbrellaChip.textContent).not.toContain('(All)');

        const razorSource = fs.readFileSync(path.join(__dirname, '../../../Components/CourseFilter.razor'), 'utf8');
        const providerSource = fs.readFileSync(path.join(__dirname, '../../../Services/CourseMetadataProvider.cs'), 'utf8');
        expect(razorSource).not.toContain('(All)');
        expect(providerSource).not.toContain('(All)');
    });

    test('intersects stored filter tags with rendered page chips without clobbering localStorage', () => {
        // Simulate selecting a course on Home that does not exist on /faqs
        localStorage.setItem('course-filter', JSON.stringify(['fixture-124-lec']));
        buildMoodleDOM({
            chips: ['fixture-131-lab'],
            sections: [
                {
                    key: 'fixture-131-lab',
                    items: [
                        { tags: ['fixture-131-lab', 'fixture-131'], label: 'FAQ 1' },
                        { tags: ['fixture-131-lab', 'fixture-131'], label: 'FAQ 2' },
                    ],
                },
            ],
        });
        loadScript();

        // Stored tag is absent on this page, so all items remain visible instead of blanking
        const visiblePosts = Array.from(document.querySelectorAll('[data-course-tags]'))
            .filter(el => el.style.display !== 'none' && !el.hidden);
        expect(visiblePosts).toHaveLength(2);
        expect(document.querySelector('[data-course-all]').getAttribute('aria-pressed')).toBe('true');

        // localStorage retains the other page's stored selection
        expect(JSON.parse(localStorage.getItem('course-filter'))).toEqual(['fixture-124-lec']);
    });

    test('ignores Object.prototype keys stored in localStorage', () => {
        localStorage.setItem('course-filter', JSON.stringify(['constructor', '__proto__', 'toString']));
        buildMoodleDOM({
            chips: ['fixture-124'],
            sections: [
                {
                    key: 'fixture-124',
                    items: [{ tags: ['fixture-124'], label: 'Item 1' }],
                },
            ],
        });
        loadScript();

        const visiblePosts = Array.from(document.querySelectorAll('[data-course-tags]'))
            .filter(el => el.style.display !== 'none' && !el.hidden);
        expect(visiblePosts).toHaveLength(1);
        expect(document.querySelector('[data-course-all]').getAttribute('aria-pressed')).toBe('true');
    });

    test('active chip and count badge use accent-contrast token classes', () => {
        buildMoodleDOM({
            chips: ['fixture-124', 'fixture-131-lab'],
            sections: [
                {
                    key: 'fixture-124',
                    items: [{ tags: ['fixture-124'], label: 'Item 1' }],
                },
            ],
        });
        loadScript();

        window.toggleCourseFilter('fixture-124');
        const chip = document.querySelector('[data-tag="fixture-124"]');
        const count = chip.querySelector('[data-chip-count]');
        expect(chip.classList.contains('bg-accent')).toBe(true);
        expect(chip.classList.contains('text-accent-contrast')).toBe(true);
        expect(chip.classList.contains('text-white')).toBe(false);
        expect(count.classList.contains('border-accent-contrast/40')).toBe(true);
        expect(count.classList.contains('text-accent-contrast')).toBe(true);
    });
});
