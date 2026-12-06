'use strict';

const fs = require('fs');
const path = require('path');

const source = fs.readFileSync(path.join(__dirname, '../course-filter.js'), 'utf8');

// course-filter.js auto-inits on load. Reset global state between tests by reloading.
function loadScript() {
    // Reset module-level state by re-executing the script.
    // eslint-disable-next-line no-new-func
    new Function(source)();
}

function buildDOM(chips = [], items = [], types = []) {
    const chipHTML = chips.map(tag =>
        `<button class="course-filter-chip" data-tag="${tag}">${tag}</button>`
    ).join('');
    const typeHTML = types.length
        ? types.map(type =>
              `<button class="material-type-chip" data-type="${type}" aria-pressed="false">${type}</button>`
          ).join('') +
          `<button id="material-type-filter-clear" style="display:none">Show All</button>`
        : '';
    const clearBtn = `<button id="course-filter-clear" style="display:none">Clear</button>`;
    const itemHTML = items.map(({ tags = [], type = '', label }) =>
        `<div data-course-tags="${tags.join(' ')}" data-material-type="${type}">${label}</div>`
    ).join('');
    document.body.innerHTML = chipHTML + typeHTML + clearBtn + itemHTML;
}

function byLabel(label) {
    return [...document.querySelectorAll('[data-course-tags]')]
        .find(el => el.textContent === label);
}

afterEach(() => {
    jest.restoreAllMocks();
    localStorage.clear();
    document.body.innerHTML = '';
});

// ─── initCourseFilter ─────────────────────────────────────────────────────────

describe('initCourseFilter', () => {
    test('restores saved filter from localStorage on init', () => {
        localStorage.setItem('course-filter', JSON.stringify(['cmsc-131']));
        buildDOM(['cmsc-131', 'cmsc-124'], [
            { tags: ['cmsc-131'], label: 'Item A' },
            { tags: ['cmsc-124'], label: 'Item B' },
        ]);
        loadScript();
        window.initCourseFilter();

        expect(document.querySelector('[data-course-tags="cmsc-131"]').style.display).toBe('');
        expect(document.querySelector('[data-course-tags="cmsc-124"]').style.display).toBe('none');
    });

    test('shows all items when no filter is saved', () => {
        buildDOM(['cmsc-131'], [{ tags: ['cmsc-131'], label: 'Item A' }]);
        loadScript();
        window.initCourseFilter();

        expect(document.querySelector('[data-course-tags="cmsc-131"]').style.display).toBe('');
    });
});

// ─── toggleCourseFilter ───────────────────────────────────────────────────────

describe('toggleCourseFilter', () => {
    beforeEach(() => {
        buildDOM(
            ['cmsc-131', 'cmsc-124'],
            [
                { tags: ['cmsc-131'], label: 'Item A' },
                { tags: ['cmsc-124'], label: 'Item B' },
                { tags: ['cmsc-131', 'cmsc-124'], label: 'Item C' },
            ]
        );
        loadScript();
        window.initCourseFilter();
    });

    test('toggling a tag hides non-matching items', () => {
        window.toggleCourseFilter('cmsc-131');
        expect(document.querySelector('[data-course-tags="cmsc-131"]').style.display).toBe('');
        expect(document.querySelector('[data-course-tags="cmsc-124"]').style.display).toBe('none');
    });

    test('toggling same tag twice restores all items', () => {
        window.toggleCourseFilter('cmsc-131');
        window.toggleCourseFilter('cmsc-131');
        document.querySelectorAll('[data-course-tags]').forEach(el => {
            expect(el.style.display).toBe('');
        });
    });

    test('two active tags show union of matching items', () => {
        window.toggleCourseFilter('cmsc-131');
        window.toggleCourseFilter('cmsc-124');
        document.querySelectorAll('[data-course-tags]').forEach(el => {
            expect(el.style.display).toBe('');
        });
    });

    test('persists selection to localStorage', () => {
        window.toggleCourseFilter('cmsc-131');
        const stored = JSON.parse(localStorage.getItem('course-filter'));
        expect(stored).toContain('cmsc-131');
    });

    test('tag comparison is case-insensitive', () => {
        window.toggleCourseFilter('CMSC-131');
        expect(document.querySelector('[data-course-tags="cmsc-131"]').style.display).toBe('');
    });

    test('active chip gets accent class', () => {
        window.toggleCourseFilter('cmsc-131');
        const chip = document.querySelector('[data-tag="cmsc-131"]');
        expect(chip.classList.contains('bg-accent-dim')).toBe(true);
    });

    test('inactive chip loses accent class', () => {
        window.toggleCourseFilter('cmsc-131');
        window.toggleCourseFilter('cmsc-131');
        const chip = document.querySelector('[data-tag="cmsc-131"]');
        expect(chip.classList.contains('bg-accent-dim')).toBe(false);
    });

    test('clear button becomes visible when a tag is active', () => {
        window.toggleCourseFilter('cmsc-131');
        expect(document.getElementById('course-filter-clear').style.display).toBe('inline-flex');
    });
});

// ─── clearCourseFilter ────────────────────────────────────────────────────────

describe('clearCourseFilter', () => {
    beforeEach(() => {
        buildDOM(
            ['cmsc-131'],
            [{ tags: ['cmsc-131'], label: 'Item A' }]
        );
        loadScript();
        window.initCourseFilter();
        window.toggleCourseFilter('cmsc-131');
    });

    test('shows all items after clear', () => {
        window.clearCourseFilter();
        expect(document.querySelector('[data-course-tags="cmsc-131"]').style.display).toBe('');
    });

    test('persists empty selection to localStorage', () => {
        window.clearCourseFilter();
        const stored = JSON.parse(localStorage.getItem('course-filter'));
        expect(stored).toEqual([]);
    });

    test('hide clear button after clear', () => {
        window.clearCourseFilter();
        expect(document.getElementById('course-filter-clear').style.display).toBe('none');
    });
});

// ─── toggleMaterialType ──────────────────────────────────────────────────────

describe('toggleMaterialType', () => {
    beforeEach(() => {
        buildDOM(
            [],
            [
                { tags: ['cmsc-131'], type: 'lab', label: 'Lab A' },
                { tags: ['cmsc-131'], type: 'lec', label: 'Lec A' },
                { tags: ['cmsc-131'], type: '', label: 'Untyped A' },
            ],
            ['lab', 'lec']
        );
        loadScript();
        window.initCourseFilter();
    });

    test('Lab hides lectures and untyped cards', () => {
        window.toggleMaterialType('lab');
        expect(byLabel('Lab A').style.display).toBe('');
        expect(byLabel('Lec A').style.display).toBe('none');
        expect(byLabel('Untyped A').style.display).toBe('none');
    });

    test('Lec hides labs and untyped cards', () => {
        window.toggleMaterialType('lec');
        expect(byLabel('Lec A').style.display).toBe('');
        expect(byLabel('Lab A').style.display).toBe('none');
        expect(byLabel('Untyped A').style.display).toBe('none');
    });

    test('toggling the active type again restores every card', () => {
        window.toggleMaterialType('lab');
        window.toggleMaterialType('lab');
        expect(byLabel('Lab A').style.display).toBe('');
        expect(byLabel('Lec A').style.display).toBe('');
        expect(byLabel('Untyped A').style.display).toBe('');
        expect(document.getElementById('material-type-filter-clear').style.display).toBe('none');
    });

    test('two active types show both typed cards and hide untyped', () => {
        window.toggleMaterialType('lab');
        window.toggleMaterialType('lec');
        expect(byLabel('Lab A').style.display).toBe('');
        expect(byLabel('Lec A').style.display).toBe('');
        expect(byLabel('Untyped A').style.display).toBe('none');
    });

    test('persists the selected types as an array', () => {
        window.toggleMaterialType('lab');
        window.toggleMaterialType('lec');
        expect(JSON.parse(localStorage.getItem('material-type-filter'))).toEqual(['lab', 'lec']);
    });

    test('reads the old single-value selection', () => {
        localStorage.setItem('material-type-filter', 'lab');
        window.initCourseFilter();
        expect(byLabel('Lab A').style.display).toBe('');
        expect(byLabel('Lec A').style.display).toBe('none');
    });

    test('updates aria-pressed and the active class', () => {
        window.toggleMaterialType('lec');
        expect(document.querySelector('[data-type="lab"]').getAttribute('aria-pressed')).toBe('false');
        expect(document.querySelector('[data-type="lec"]').getAttribute('aria-pressed')).toBe('true');
        expect(document.querySelector('[data-type="lec"]').classList.contains('bg-accent-dim')).toBe(true);
    });

    test('shows the type clear button while a type is active', () => {
        window.toggleMaterialType('lab');
        expect(document.getElementById('material-type-filter-clear').style.display).toBe('inline-flex');
    });

    test('ignores a saved type that is absent from the page', () => {
        localStorage.setItem('material-type-filter', JSON.stringify(['lab']));
        buildDOM(
            [],
            [
                { type: 'lec', label: 'Lec B' },
                { type: '', label: 'Untyped B' },
            ],
            ['lec']
        );
        loadScript();
        window.initCourseFilter();

        expect(byLabel('Lec B').style.display).toBe('');
        expect(byLabel('Untyped B').style.display).toBe('');
        expect(document.querySelector('[data-type="lec"]').getAttribute('aria-pressed')).toBe('false');
        expect(document.getElementById('material-type-filter-clear').style.display).toBe('none');
    });
});

// ─── clearMaterialType ───────────────────────────────────────────────────────

describe('clearMaterialType', () => {
    beforeEach(() => {
        buildDOM(
            [],
            [
                { type: 'lab', label: 'Lab A' },
                { type: 'lec', label: 'Lec A' },
                { type: '', label: 'Untyped A' },
            ],
            ['lab', 'lec']
        );
        loadScript();
        window.initCourseFilter();
        window.toggleMaterialType('lab');
    });

    test('shows all cards after clear', () => {
        window.clearMaterialType();
        expect(byLabel('Lab A').style.display).toBe('');
        expect(byLabel('Lec A').style.display).toBe('');
        expect(byLabel('Untyped A').style.display).toBe('');
    });

    test('persists an empty selection', () => {
        window.clearMaterialType();
        expect(JSON.parse(localStorage.getItem('material-type-filter'))).toEqual([]);
    });

    test('hides the clear button after clear', () => {
        window.clearMaterialType();
        expect(document.getElementById('material-type-filter-clear').style.display).toBe('none');
    });
});

// ─── combined course and type filters ────────────────────────────────────────

describe('combined course and type filters', () => {
    beforeEach(() => {
        buildDOM(
            ['cmsc-131', 'cmsc-124'],
            [
                { tags: ['cmsc-131'], type: 'lab', label: '131 Lab' },
                { tags: ['cmsc-131'], type: 'lec', label: '131 Lec' },
                { tags: ['cmsc-124'], type: 'lab', label: '124 Lab' },
            ],
            ['lab', 'lec']
        );
        loadScript();
        window.initCourseFilter();
    });

    test('an active course tag and type show only the intersection', () => {
        window.toggleCourseFilter('cmsc-131');
        window.toggleMaterialType('lab');

        expect(byLabel('131 Lab').style.display).toBe('');
        expect(byLabel('131 Lec').style.display).toBe('none');
        expect(byLabel('124 Lab').style.display).toBe('none');
    });

    test('clearing the course filter keeps the type selection', () => {
        window.toggleCourseFilter('cmsc-131');
        window.toggleMaterialType('lab');
        window.clearCourseFilter();

        expect(byLabel('131 Lab').style.display).toBe('');
        expect(byLabel('124 Lab').style.display).toBe('');
        expect(byLabel('131 Lec').style.display).toBe('none');
    });
});
