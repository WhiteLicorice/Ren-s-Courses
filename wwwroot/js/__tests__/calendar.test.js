'use strict';

const fs = require('fs');
const path = require('path');

const source = fs.readFileSync(path.join(__dirname, '../calendar.js'), 'utf8');

function loadScript() {
    // eslint-disable-next-line no-new-func
    new Function(source)();
}

function buildCalendarDOM() {
    document.body.innerHTML = `
        <div id="cal-title">./Calendar</div>
        <div id="cal-subtitle" data-default="Displaying schedule...">Displaying schedule...</div>
        <button id="cal-reset-btn" style="display:none">Reset</button>
        <button class="filter-btn" data-tag="holiday">Holiday</button>
        <button class="filter-btn" data-tag="deadline">Deadline</button>
        <div class="calendar-event tag-holiday">Holiday event</div>
        <div class="calendar-event tag-deadline">Deadline event</div>
        <div class="calendar-event tag-holiday tag-deadline">Both</div>
    `;
}

function buildCalendarNavDOM() {
    document.body.innerHTML = `
        <div id="month-label">Month</div>
        <div class="month-view" data-index="0" data-label="January 2026"></div>
        <div class="month-view hidden" data-index="1" data-label="February 2026"></div>
        <div class="month-view hidden" data-index="2" data-label="March 2026"></div>
    `;
}

afterEach(() => {
    jest.restoreAllMocks();
    document.body.innerHTML = '';
    document.head.innerHTML = '';
});

// ─── dead legacy API removal ──────────────────────────────────────────────────

describe('legacy filterCalendar removal', () => {
    beforeEach(() => {
        delete window.filterCalendar;
        loadScript();
    });

    test('does not expose removed window.filterCalendar', () => {
        expect(window.filterCalendar).toBeUndefined();
    });
});

// ─── filterCalendarMulti ──────────────────────────────────────────────────────

describe('filterCalendarMulti', () => {
    beforeEach(() => {
        buildCalendarDOM();
        loadScript();
    });

    test('empty array restores all events', () => {
        window.filterCalendarMulti([]);
        document.querySelectorAll('.calendar-event').forEach(el => {
            expect(el.style.display).toBe('');
        });
    });

    test('single tag hides non-matching events', () => {
        window.filterCalendarMulti(['holiday']);
        expect(document.querySelector('.tag-deadline:not(.tag-holiday)').style.display).toBe('none');
    });

    test('multiple tags show union of matches', () => {
        window.filterCalendarMulti(['holiday', 'deadline']);
        document.querySelectorAll('.calendar-event').forEach(el => {
            expect(el.style.display).toBe('');
        });
    });

    test('updates cal-title and cal-subtitle with active tags using safe DOM nodes', () => {
        window.filterCalendarMulti(['holiday', 'deadline']);
        const title = document.getElementById('cal-title');
        const subtitle = document.getElementById('cal-subtitle');

        expect(title.textContent).toBe('#holiday, deadline');
        expect(title.querySelector('span.text-accent').textContent).toBe('#');
        expect(subtitle.textContent).toBe('Filtering by holiday, deadline.');
        expect(subtitle.querySelector('span.text-text-main.font-semibold').textContent).toBe('holiday, deadline');
        expect(document.getElementById('cal-reset-btn').style.display).toBe('flex');
    });

    test('resets cal-title and cal-subtitle when tags are cleared', () => {
        window.filterCalendarMulti(['holiday']);
        window.filterCalendarMulti([]);

        const title = document.getElementById('cal-title');
        const subtitle = document.getElementById('cal-subtitle');

        expect(title.textContent).toBe('./Calendar');
        expect(title.querySelector('span.text-accent').textContent).toBe('./');
        expect(subtitle.textContent).toBe('Displaying schedule...');
        expect(document.getElementById('cal-reset-btn').style.display).toBe('none');
    });

    test('renders tag strings safely without HTML/XSS injection', () => {
        const xssTag = '<img src=x onerror=alert(1)><script>window.__xss=1</script>';
        window.filterCalendarMulti([xssTag]);

        const title = document.getElementById('cal-title');
        const subtitle = document.getElementById('cal-subtitle');

        expect(title.querySelector('img')).toBeNull();
        expect(title.querySelector('script')).toBeNull();
        expect(subtitle.querySelector('img')).toBeNull();
        expect(subtitle.querySelector('script')).toBeNull();
        expect(title.textContent).toBe(`#${xssTag}`);
        expect(subtitle.textContent).toBe(`Filtering by ${xssTag}.`);
        expect(window.__xss).toBeUndefined();
    });

    test('matches mixed-case and uppercase course tags case-insensitively', () => {
        document.body.innerHTML = `
            <div id="cal-title">./Calendar</div>
            <div id="cal-subtitle" data-default="Displaying schedule...">Displaying schedule...</div>
            <button id="cal-reset-btn" style="display:none">Reset</button>
            <button class="filter-btn" data-tag="SYNTH-101">SYNTH-101</button>
            <button class="filter-btn" data-tag="Lab Work">Lab Work</button>
            <div class="calendar-event tag-SYNTH-101" data-id="upper">Upper tag event</div>
            <div class="calendar-event tag-synth-101" data-id="lower">Lower tag event</div>
            <div class="calendar-event tag-Lab-Work" data-id="spaced">Spaced mixed-case event</div>
            <div class="calendar-event tag-other-course" data-id="other">Other course event</div>
        `;

        window.filterCalendarMulti(['synth-101']);
        expect(document.querySelector('[data-id="upper"]').style.display).toBe('');
        expect(document.querySelector('[data-id="lower"]').style.display).toBe('');
        expect(document.querySelector('[data-id="spaced"]').style.display).toBe('none');
        expect(document.querySelector('[data-id="other"]').style.display).toBe('none');

        window.filterCalendarMulti(['LAB WORK']);
        expect(document.querySelector('[data-id="spaced"]').style.display).toBe('');
        expect(document.querySelector('[data-id="upper"]').style.display).toBe('none');
    });

    test('re-packs desktop events and overflow after filtering (including mixed-case tags)', () => {
        document.body.innerHTML = `
            <div>
                <button class="show-more-btn"
                    data-date-label="January 5"
                    data-overflow='[{"title":"Event 5","cssClass":"tag-SYNTH-101"}]'
                    data-events='[
                        {"title":"Event 1","cssClass":"tag-SYNTH-101"},
                        {"title":"Event 2","cssClass":"tag-synth-101"},
                        {"title":"Event 3","cssClass":"tag-deadline"},
                        {"title":"Event 4","cssClass":"tag-Synth-101"},
                        {"title":"Event 5","cssClass":"tag-SYNTH-101"}
                    ]'>
                    +1 more
                </button>
                <div class="calendar-cell-events">
                    <div class="calendar-event tag-SYNTH-101">Event 1</div>
                    <div class="calendar-event tag-synth-101">Event 2</div>
                    <div class="calendar-event tag-deadline">Event 3</div>
                    <div class="calendar-event tag-Synth-101">Event 4</div>
                    <div class="calendar-event tag-SYNTH-101">Event 5</div>
                </div>
            </div>
        `;

        window.filterCalendarMulti(['synth-101']);

        const events = [...document.querySelectorAll('.calendar-cell-events .calendar-event')];
        expect(events.map(event => event.style.display)).toEqual(['', '', 'none', '', 'none']);
        expect(document.querySelector('.show-more-btn').textContent.trim()).toBe('+1 more');
        expect(JSON.parse(document.querySelector('.show-more-btn').dataset.overflow)[0].title).toBe('Event 5');
    });
});

// ─── toggleCalendarTag / clearCalendarFilter ──────────────────────────────────

describe('toggleCalendarTag', () => {
    beforeEach(() => {
        buildCalendarDOM();
        loadScript();
    });

    test('toggling a tag hides non-matching events', () => {
        window.toggleCalendarTag('holiday');
        expect(document.querySelector('.tag-deadline:not(.tag-holiday)').style.display).toBe('none');
    });

    test('toggling same tag twice restores all events', () => {
        window.toggleCalendarTag('holiday');
        window.toggleCalendarTag('holiday');
        document.querySelectorAll('.calendar-event').forEach(el => {
            expect(el.style.display).toBe('');
        });
    });

    test('active chip gets accent class', () => {
        window.toggleCalendarTag('holiday');
        expect(document.querySelector('[data-tag="holiday"]').classList.contains('bg-accent-dim')).toBe(true);
    });

    test('toggling mixed-case course tag matches mixed-case events and activates chip', () => {
        document.body.innerHTML = `
            <div id="cal-title">./Calendar</div>
            <div id="cal-subtitle" data-default="Displaying schedule...">Displaying schedule...</div>
            <button id="cal-reset-btn" style="display:none">Reset</button>
            <button class="filter-btn" data-tag="SYNTH-202">SYNTH-202</button>
            <div class="calendar-event tag-SYNTH-202" data-id="match">Matched event</div>
            <div class="calendar-event tag-other" data-id="other">Other event</div>
        `;

        window.toggleCalendarTag('SYNTH-202');

        expect(document.querySelector('[data-id="match"]').style.display).toBe('');
        expect(document.querySelector('[data-id="other"]').style.display).toBe('none');
        const chip = document.querySelector('[data-tag="SYNTH-202"]');
        expect(chip.getAttribute('aria-pressed')).toBe('true');
        expect(chip.classList.contains('bg-accent-dim')).toBe(true);
    });
});

describe('clearCalendarFilter', () => {
    beforeEach(() => {
        buildCalendarDOM();
        loadScript();
        window.toggleCalendarTag('holiday');
    });

    test('restores all events', () => {
        window.clearCalendarFilter();
        document.querySelectorAll('.calendar-event').forEach(el => {
            expect(el.style.display).toBe('');
        });
    });

    test('deactivates all chips', () => {
        window.clearCalendarFilter();
        document.querySelectorAll('.filter-btn').forEach(btn => {
            expect(btn.classList.contains('bg-accent-dim')).toBe(false);
        });
    });
});

// ─── initCalendarNav ──────────────────────────────────────────────────────────

describe('initCalendarNav', () => {
    beforeEach(() => {
        buildCalendarNavDOM();
        loadScript();
        window.initCalendarNav();
    });

    test('no-op when month-label is absent', () => {
        document.body.innerHTML = '';
        loadScript();
        expect(() => window.initCalendarNav()).not.toThrow();
    });

    test('changeMonth(1) moves to next month', () => {
        window.changeMonth(1);
        expect(document.querySelector('[data-index="1"]').classList.contains('hidden')).toBe(false);
        expect(document.getElementById('month-label').innerText).toBe('February 2026');
    });

    test('changeMonth(-1) does not go below index 0', () => {
        window.changeMonth(-1);
        expect(document.querySelector('[data-index="0"]').classList.contains('hidden')).toBe(false);
    });

    test('changeMonth past last index is a no-op', () => {
        window.changeMonth(1);
        window.changeMonth(1);
        window.changeMonth(1); // index 3 out of range
        expect(document.querySelector('[data-index="2"]').classList.contains('hidden')).toBe(false);
    });
});

// ─── openEventPopoverFromData / closeEventPopover ─────────────────────────────

describe('openEventPopoverFromData', () => {
    function buildPopoverDOM() {
        document.body.innerHTML = `
            <div id="calendar-popover" class="hidden" style="position:fixed">
                <div id="calendar-popover-title"></div>
                <button type="button" id="popover-close-btn" aria-label="Close popover">x</button>
                <div id="calendar-popover-events"></div>
            </div>
            <button class="show-more-btn"
                data-cell="2026-01-05"
                data-date-label="January 5"
                data-overflow='[{"title":"Event 1","tooltip":"Tip","cssClass":"bg-red"},{"title":"Event 2","url":"https://example.com","tooltip":"Tip2","cssClass":"bg-blue"}]'>
                +2 more
            </button>
        `;
    }

    beforeEach(() => {
        buildPopoverDOM();
        loadScript();
        // Stub getBoundingClientRect for jsdom.
        Element.prototype.getBoundingClientRect = jest.fn(() => ({
            top: 100, bottom: 120, left: 50, right: 150, width: 100, height: 20,
        }));
        Object.defineProperty(window, 'innerWidth', { value: 1024, configurable: true });
        Object.defineProperty(window, 'innerHeight', { value: 768, configurable: true });
    });

    test('removes "hidden" class from popover', () => {
        const btn = document.querySelector('.show-more-btn');
        window.openEventPopoverFromData(btn);
        expect(document.getElementById('calendar-popover').classList.contains('hidden')).toBe(false);
    });

    test('sets popover title from data-date-label', () => {
        window.openEventPopoverFromData(document.querySelector('.show-more-btn'));
        expect(document.getElementById('calendar-popover-title').textContent).toBe('January 5');
    });

    test('renders overflow events in the popover', () => {
        window.openEventPopoverFromData(document.querySelector('.show-more-btn'));
        expect(document.getElementById('calendar-popover-events').children.length).toBe(2);
    });

    test('renders linked events as <a> elements with rel="noopener noreferrer"', () => {
        window.openEventPopoverFromData(document.querySelector('.show-more-btn'));
        const links = document.querySelectorAll('#calendar-popover-events a');
        expect(links.length).toBe(1);
        expect(links[0].target).toBe('_blank');
        expect(links[0].rel).toBe('noopener noreferrer');
    });

    test('sets aria-expanded="true" on trigger button and moves focus to close button', () => {
        const btn = document.querySelector('.show-more-btn');
        const closeBtn = document.getElementById('popover-close-btn');
        window.openEventPopoverFromData(btn);
        expect(btn.getAttribute('aria-expanded')).toBe('true');
        expect(document.activeElement).toBe(closeBtn);
    });

    test('no-op when buttonEl is null', () => {
        expect(() => window.openEventPopoverFromData(null)).not.toThrow();
    });
});

describe('closeEventPopover', () => {
    function buildOpenPopoverDOM() {
        document.body.innerHTML = `
            <div id="calendar-popover" data-active-cell="2026-01-05">
                <div id="calendar-popover-title"></div>
                <div id="calendar-popover-events"></div>
            </div>
            <button data-cell="2026-01-05" aria-expanded="true"></button>
        `;
    }

    beforeEach(() => {
        buildOpenPopoverDOM();
        loadScript();
    });

    test('adds "hidden" class to popover', () => {
        window.closeEventPopover();
        expect(document.getElementById('calendar-popover').classList.contains('hidden')).toBe(true);
    });

    test('sets aria-expanded="false" and returns focus to the active trigger button', () => {
        const trigger = document.querySelector('[data-cell="2026-01-05"]');
        window.closeEventPopover();
        expect(trigger.getAttribute('aria-expanded')).toBe('false');
        expect(document.activeElement).toBe(trigger);
    });

    test('clears data-active-cell', () => {
        window.closeEventPopover();
        expect(document.getElementById('calendar-popover').dataset.activeCell).toBe('');
    });

    test('no-op when popover element is absent', () => {
        document.body.innerHTML = '';
        expect(() => window.closeEventPopover()).not.toThrow();
    });
});

// ─── initCalendarExpansion (auto-init & popover dismissal) ────────────────────

describe('initCalendarExpansion', () => {
    function buildInteractivePopoverDOM() {
        document.body.innerHTML = `
            <div id="outside-area">Outside</div>
            <div id="calendar-popover" data-active-cell="2026-01-05">
                <div id="calendar-popover-title">January 5</div>
                <div id="calendar-popover-events">
                    <div class="calendar-event"><span>Overflow event</span></div>
                </div>
            </div>
            <button class="show-more-btn" data-cell="2026-01-05" aria-expanded="true">
                <span class="show-more-label">+1 more</span>
            </button>
        `;
    }

    beforeEach(() => {
        buildInteractivePopoverDOM();
        loadScript();
    });

    test('auto-initializes and dismisses open popover on Escape key', () => {
        const popover = document.getElementById('calendar-popover');
        const trigger = document.querySelector('.show-more-btn');

        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

        expect(popover.classList.contains('hidden')).toBe(true);
        expect(trigger.getAttribute('aria-expanded')).toBe('false');
        expect(popover.dataset.activeCell).toBe('');
    });

    test('does not dismiss popover on non-Escape keys', () => {
        const popover = document.getElementById('calendar-popover');

        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

        expect(popover.classList.contains('hidden')).toBe(false);
    });

    test('dismisses open popover on outside click', () => {
        const popover = document.getElementById('calendar-popover');
        const trigger = document.querySelector('.show-more-btn');

        document.getElementById('outside-area').click();

        expect(popover.classList.contains('hidden')).toBe(true);
        expect(trigger.getAttribute('aria-expanded')).toBe('false');
    });

    test('does not dismiss popover when clicking inside popover', () => {
        const popover = document.getElementById('calendar-popover');

        document.getElementById('calendar-popover-title').click();

        expect(popover.classList.contains('hidden')).toBe(false);
    });

    test('does not dismiss popover when clicking show-more button or its child', () => {
        const popover = document.getElementById('calendar-popover');

        document.querySelector('.show-more-label').click();

        expect(popover.classList.contains('hidden')).toBe(false);
    });

    test('is idempotent and does not register duplicate listeners when called repeatedly', () => {
        window.initCalendarExpansion();
        window.initCalendarExpansion();
        const closeSpy = jest.spyOn(window, 'closeEventPopover');

        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

        expect(closeSpy).toHaveBeenCalledTimes(1);
    });

    test('defers initialization to DOMContentLoaded when document.readyState is loading', () => {
        const originalDescriptor = Object.getOwnPropertyDescriptor(document, 'readyState');
        const addEventSpy = jest.spyOn(document, 'addEventListener');
        Object.defineProperty(document, 'readyState', { value: 'loading', configurable: true });

        try {
            loadScript();
            expect(addEventSpy).toHaveBeenCalledWith(
                'DOMContentLoaded',
                window.initCalendarExpansion,
                { once: true }
            );
        } finally {
            if (originalDescriptor) {
                Object.defineProperty(document, 'readyState', originalDescriptor);
            } else {
                Object.defineProperty(document, 'readyState', { value: 'complete', configurable: true });
            }
        }
    });
});

// ─── Wave 2 regressions: nav disabled bounds, malformed JSON guard, popover Tab trap ───

describe('initCalendarNav: Previous/Next disabled bounds', () => {
    beforeEach(() => {
        document.body.innerHTML = `
            <button type="button" onclick="changeMonth(-1)" aria-label="Previous month">Prev</button>
            <div id="month-label">Month</div>
            <button type="button" onclick="changeMonth(1)" aria-label="Next month">Next</button>
            <div class="month-view" data-index="0" data-label="January 2026"></div>
            <div class="month-view hidden" data-index="1" data-label="February 2026"></div>
            <div class="month-view hidden" data-index="2" data-label="March 2026"></div>
        `;
        loadScript();
        window.initCalendarNav();
    });

    test('disables Previous button on first month and enables Next button', () => {
        const prevBtn = document.querySelector('button[aria-label="Previous month"]');
        const nextBtn = document.querySelector('button[aria-label="Next month"]');

        expect(prevBtn.disabled).toBe(true);
        expect(nextBtn.disabled).toBe(false);
    });

    test('enables both Previous and Next buttons on middle month', () => {
        const prevBtn = document.querySelector('button[aria-label="Previous month"]');
        const nextBtn = document.querySelector('button[aria-label="Next month"]');

        window.changeMonth(1);

        expect(prevBtn.disabled).toBe(false);
        expect(nextBtn.disabled).toBe(false);
    });

    test('disables Next button on last month and keeps Previous enabled', () => {
        const prevBtn = document.querySelector('button[aria-label="Previous month"]');
        const nextBtn = document.querySelector('button[aria-label="Next month"]');

        window.changeMonth(1);
        window.changeMonth(1);

        expect(prevBtn.disabled).toBe(false);
        expect(nextBtn.disabled).toBe(true);
    });
});

describe('openEventPopoverFromData: malformed JSON guard', () => {
    test('handles invalid JSON in data-overflow without throwing', () => {
        document.body.innerHTML = `
            <div id="calendar-popover" class="hidden" style="position:fixed">
                <div id="calendar-popover-title"></div>
                <button type="button" id="popover-close-btn" aria-label="Close popover">x</button>
                <div id="calendar-popover-events"></div>
            </div>
            <button class="show-more-btn"
                data-cell="2026-01-05"
                data-date-label="January 5"
                data-overflow="{not valid json">
                +1 more
            </button>
        `;
        loadScript();
        Element.prototype.getBoundingClientRect = jest.fn(() => ({
            top: 100, bottom: 120, left: 50, right: 150, width: 100, height: 20,
        }));
        const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

        expect(() => window.openEventPopoverFromData(document.querySelector('.show-more-btn'))).not.toThrow();
        expect(errorSpy).toHaveBeenCalled();
        expect(document.getElementById('calendar-popover-events').children.length).toBe(0);
    });
});

describe('initCalendarExpansion: Tab focus trap inside #calendar-popover', () => {
    beforeEach(() => {
        document.body.innerHTML = `
            <button id="outside-btn" type="button">Outside</button>
            <div id="calendar-popover" data-active-cell="2026-01-05">
                <div id="calendar-popover-title">January 5</div>
                <button type="button" id="popover-close-btn" aria-label="Close popover">x</button>
                <div id="calendar-popover-events">
                    <a id="popover-link-1" href="https://example.com/1">Event 1</a>
                    <a id="popover-link-2" href="https://example.com/2">Event 2</a>
                </div>
            </div>
        `;
        loadScript();
    });

    test('wraps Tab from last focusable element back to first focusable element', () => {
        const closeBtn = document.getElementById('popover-close-btn');
        const lastLink = document.getElementById('popover-link-2');
        lastLink.focus();

        const event = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
        document.dispatchEvent(event);

        expect(event.defaultPrevented).toBe(true);
        expect(document.activeElement).toBe(closeBtn);
    });

    test('wraps Shift+Tab from first focusable element to last focusable element', () => {
        const closeBtn = document.getElementById('popover-close-btn');
        const lastLink = document.getElementById('popover-link-2');
        closeBtn.focus();

        const event = new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true });
        document.dispatchEvent(event);

        expect(event.defaultPrevented).toBe(true);
        expect(document.activeElement).toBe(lastLink);
    });

    test('pulls focus back into popover if Tab is pressed while focus is outside', () => {
        const closeBtn = document.getElementById('popover-close-btn');
        document.getElementById('outside-btn').focus();

        const event = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
        document.dispatchEvent(event);

        expect(event.defaultPrevented).toBe(true);
        expect(document.activeElement).toBe(closeBtn);
    });

    test('does not trap Tab when popover is hidden', () => {
        document.getElementById('calendar-popover').classList.add('hidden');
        document.getElementById('outside-btn').focus();

        const event = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
        document.dispatchEvent(event);

        expect(event.defaultPrevented).toBe(false);
    });
});

describe('calendar Wave 3 regression guards', () => {
    test('guards non-array data-events JSON in updateCalendarDesktopOverflow', () => {
        document.body.innerHTML = `
            <div>
                <button class="show-more-btn"
                    data-date-label="January 5"
                    data-overflow='[{"title":"Old"}]'
                    data-events='{"not":"an-array"}'>
                    +1 more
                </button>
                <div class="calendar-cell-events">
                    <div class="calendar-event tag-holiday">Holiday event</div>
                </div>
            </div>
        `;
        loadScript();

        expect(() => window.filterCalendarMulti(['holiday'])).not.toThrow();

        const btn = document.querySelector('.show-more-btn');
        expect(btn.style.display).toBe('none');
        expect(btn.dataset.overflow).toBe('[]');
    });

    test('rejects javascript: URLs in openEventPopoverFromData and renders <div> instead of <a>', () => {
        const overflow = [
            { title: 'Malicious', url: 'javascript:alert(1)', cssClass: 'tag-deadline', tooltip: 'Bad link' },
            { title: 'Safe', url: 'https://example.com/safe', cssClass: 'tag-holiday', tooltip: 'Good link' },
        ];
        document.body.innerHTML = `
            <div id="calendar-popover" class="hidden" style="position:fixed">
                <div id="calendar-popover-title"></div>
                <button type="button" id="popover-close-btn" aria-label="Close popover">x</button>
                <div id="calendar-popover-events"></div>
            </div>
            <button class="show-more-btn"
                data-cell="2026-01-05"
                data-date-label="January 5"
                data-overflow='${JSON.stringify(overflow)}'>
                +2 more
            </button>
        `;
        loadScript();
        Element.prototype.getBoundingClientRect = jest.fn(() => ({
            top: 100, bottom: 120, left: 50, right: 150, width: 100, height: 20,
        }));

        window.openEventPopoverFromData(document.querySelector('.show-more-btn'));

        const items = [...document.getElementById('calendar-popover-events').children];
        expect(items).toHaveLength(2);
        expect(items[0].tagName).toBe('DIV');
        expect(items[0].getAttribute('href')).toBeNull();
        expect(items[0].querySelector('.font-medium').textContent).toBe('Malicious');
        expect(items[0].querySelector('.sr-only').textContent).toContain('Bad link');

        expect(items[1].tagName).toBe('A');
        expect(items[1].getAttribute('href')).toBe('https://example.com/safe');
        expect(items[1].textContent).toBe('Safe');
    });

    test('resets aria-expanded="false" on previous .show-more-btn when opening a second cell directly', () => {
        document.body.innerHTML = `
            <div id="calendar-popover" class="hidden" style="position:fixed">
                <div id="calendar-popover-title"></div>
                <button type="button" id="popover-close-btn" aria-label="Close popover">x</button>
                <div id="calendar-popover-events"></div>
            </div>
            <button id="cell-btn-1" class="show-more-btn"
                aria-expanded="false"
                data-cell="2026-01-05"
                data-date-label="January 5"
                data-overflow='[{"title":"Event A","cssClass":"tag-holiday","tooltip":"A"}]'>
                +1 more
            </button>
            <button id="cell-btn-2" class="show-more-btn"
                aria-expanded="false"
                data-cell="2026-01-06"
                data-date-label="January 6"
                data-overflow='[{"title":"Event B","cssClass":"tag-deadline","tooltip":"B"}]'>
                +1 more
            </button>
        `;
        loadScript();
        Element.prototype.getBoundingClientRect = jest.fn(() => ({
            top: 100, bottom: 120, left: 50, right: 150, width: 100, height: 20,
        }));

        const btn1 = document.getElementById('cell-btn-1');
        const btn2 = document.getElementById('cell-btn-2');
        const popover = document.getElementById('calendar-popover');

        window.openEventPopoverFromData(btn1);
        expect(btn1.getAttribute('aria-expanded')).toBe('true');
        expect(popover.dataset.activeCell).toBe('2026-01-05');

        window.openEventPopoverFromData(btn2);
        expect(btn1.getAttribute('aria-expanded')).toBe('false');
        expect(btn2.getAttribute('aria-expanded')).toBe('true');
        expect(popover.dataset.activeCell).toBe('2026-01-06');
    });
});

describe('closeEventPopover focus handling', () => {
    beforeEach(() => {
        document.body.innerHTML = `
            <button type="button" id="prev-month-btn" onclick="changeMonth(-1)" aria-label="Previous month">Prev</button>
            <div id="month-label">January 2026</div>
            <button type="button" id="next-month-btn" onclick="changeMonth(1)" aria-label="Next month">Next</button>
            <button type="button" id="outside-target">Outside target</button>
            <div class="month-view" data-index="0" data-label="January 2026">
                <button id="cell-btn-1" class="show-more-btn"
                    aria-expanded="false"
                    data-cell="2026-01-05"
                    data-date-label="January 5"
                    data-overflow='[{"title":"Event A","cssClass":"tag-holiday","tooltip":"A"}]'>
                    +1 more
                </button>
            </div>
            <div class="month-view hidden" data-index="1" data-label="February 2026"></div>
            <div id="calendar-popover" class="hidden" style="position:fixed">
                <div id="calendar-popover-title"></div>
                <button type="button" id="popover-close-btn" aria-label="Close popover">x</button>
                <div id="calendar-popover-events"></div>
            </div>
        `;
        loadScript();
        window.initCalendarNav();
        Element.prototype.getBoundingClientRect = jest.fn(() => ({
            top: 100, bottom: 120, left: 50, right: 150, width: 100, height: 20,
        }));
    });

    test('outside click closes #calendar-popover without stealing focus back to .show-more-btn', () => {
        const triggerBtn = document.getElementById('cell-btn-1');
        const outsideTarget = document.getElementById('outside-target');
        const popover = document.getElementById('calendar-popover');

        window.openEventPopoverFromData(triggerBtn);
        expect(popover.classList.contains('hidden')).toBe(false);

        outsideTarget.focus();
        outsideTarget.click();

        expect(popover.classList.contains('hidden')).toBe(true);
        expect(triggerBtn.getAttribute('aria-expanded')).toBe('false');
        expect(document.activeElement).toBe(outsideTarget);
    });

    test('changeMonth() closes an open #calendar-popover without stealing focus back to .show-more-btn', () => {
        const triggerBtn = document.getElementById('cell-btn-1');
        const nextBtn = document.getElementById('next-month-btn');
        const popover = document.getElementById('calendar-popover');

        window.openEventPopoverFromData(triggerBtn);
        expect(popover.classList.contains('hidden')).toBe(false);

        nextBtn.focus();
        window.changeMonth(1);

        expect(popover.classList.contains('hidden')).toBe(true);
        expect(triggerBtn.getAttribute('aria-expanded')).toBe('false');
        expect(document.activeElement).toBe(nextBtn);
    });

    test('explicit close via closeEventPopover() and Escape still returns focus to .show-more-btn', () => {
        const triggerBtn = document.getElementById('cell-btn-1');
        const popover = document.getElementById('calendar-popover');

        window.openEventPopoverFromData(triggerBtn);
        window.closeEventPopover();

        expect(popover.classList.contains('hidden')).toBe(true);
        expect(document.activeElement).toBe(triggerBtn);

        window.openEventPopoverFromData(triggerBtn);
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

        expect(popover.classList.contains('hidden')).toBe(true);
        expect(document.activeElement).toBe(triggerBtn);
    });
});
