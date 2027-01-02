// wwwroot/calendar.js

/**
 * CALENDAR FILTERING LOGIC
 * * Pivoted to JS to avoid 404s on static host.
 * * Toggles visibility of events based on 'tag-{TagName}' class (case-insensitive).
 */
const CALENDAR_VISIBLE_EVENT_LIMIT = 3;

const calendarTagClass = tag => `tag-${String(tag).toLowerCase().replace(/\s+/g, '-')}`;

const calendarEventMatchesTags = (event, tags) => {
    if (tags.length === 0) return true;
    const eventClasses = Array.from(event.classList, cls => cls.toLowerCase());
    return tags.some(tag => eventClasses.includes(calendarTagClass(tag)));
};

function updateCalendarDesktopOverflow(tags) {
    document.querySelectorAll('.calendar-cell-events').forEach(container => {
        const events = [...container.querySelectorAll('.calendar-event')];
        const matchingEvents = events.filter(event => calendarEventMatchesTags(event, tags));

        events.forEach(event => {
            const matchingIndex = matchingEvents.indexOf(event);
            event.style.display = matchingIndex >= 0 && matchingIndex < CALENDAR_VISIBLE_EVENT_LIMIT
                ? ''
                : 'none';
        });

        const moreButton = container.parentElement?.querySelector('.show-more-btn');
        if (!moreButton) return;

        let eventData;
        try {
            eventData = JSON.parse(moreButton.dataset.events || '[]');
            if (!Array.isArray(eventData)) eventData = [];
        } catch (error) {
            console.error('Failed to parse calendar event data', error);
            eventData = [];
        }

        const matchingData = eventData.filter(event => {
            if (tags.length === 0) return true;
            const eventClasses = (event.cssClass || '').toLowerCase().split(/\s+/).filter(Boolean);
            return tags.some(tag => eventClasses.includes(calendarTagClass(tag)));
        });
        const overflowData = matchingData.slice(CALENDAR_VISIBLE_EVENT_LIMIT);

        moreButton.style.display = overflowData.length > 0 ? '' : 'none';
        moreButton.textContent = overflowData.length > 0 ? `+${overflowData.length} more` : '';
        moreButton.dataset.overflow = JSON.stringify(overflowData);
        moreButton.setAttribute(
            'aria-label',
            `Show ${overflowData.length} more events for ${moreButton.dataset.dateLabel || ''}`
        );
    });
}

function applyCalendarEventFilter(tags) {
    const selectedTags = Array.isArray(tags) ? tags.filter(Boolean) : [];
    document.querySelectorAll('.calendar-event').forEach(event => {
        event.style.display = calendarEventMatchesTags(event, selectedTags) ? '' : 'none';
    });
    updateCalendarDesktopOverflow(selectedTags);
}

/**
 * CALENDAR NAVIGATION LOGIC
 * Handles month switching (Previous/Next buttons).
 * Initialized via Blazor OnAfterRender or DOMContentLoaded.
 */
window.initCalendarNav = () => {
    let currentIndex = 0;
    const months = document.querySelectorAll('.month-view');
    const label = document.getElementById('month-label');
    const prevBtn = document.querySelector('button[aria-label="Previous month"], button[onclick="changeMonth(-1)"]');
    const nextBtn = document.querySelector('button[aria-label="Next month"], button[onclick="changeMonth(1)"]');

    // Exit if we are not on the calendar page or elements missing
    if (!label || months.length === 0) return;

    function updateView() {
        months.forEach(m => {
            if (parseInt(m.dataset.index) === currentIndex) {
                m.classList.remove('hidden');
                label.innerText = m.dataset.label;
            } else {
                m.classList.add('hidden');
            }
        });
        if (prevBtn) prevBtn.disabled = currentIndex <= 0;
        if (nextBtn) nextBtn.disabled = currentIndex >= months.length - 1;
    }

    // Initialize state based on the HTML rendered by Razor (find the visible one)
    months.forEach(m => {
        if (!m.classList.contains('hidden')) {
            currentIndex = parseInt(m.dataset.index);
            label.innerText = m.dataset.label;
        }
    });
    updateView();

    // Expose the change function to the global scope so HTML buttons can call it.
    // We attach it here because it relies on the 'currentIndex' closure above.
    window.changeMonth = function (direction) {
        let newIndex = currentIndex + direction;
        if (newIndex >= 0 && newIndex < months.length) {
            currentIndex = newIndex;
            updateView();
            window.closeEventPopover({ returnFocus: false });
        }
    };
};

/**
 * CALENDAR EVENT POPOVER
 * Opens a floating popover showing overflow events for a given cell.
 * Reads event data from the button's data-overflow JSON attribute with no DOM traversal needed.
 * Called by the "+X more" button on calendar cells with >3 events.
 */
window.openEventPopoverFromData = (buttonEl) => {
    const popover = document.getElementById('calendar-popover');
    const titleEl = document.getElementById('calendar-popover-title');
    const eventsEl = document.getElementById('calendar-popover-events');

    if (!popover || !titleEl || !eventsEl || !buttonEl) return;

    titleEl.textContent = buttonEl.dataset.dateLabel || '';

    let overflowData;
    try {
        overflowData = JSON.parse(buttonEl.dataset.overflow || '[]');
        if (!Array.isArray(overflowData)) overflowData = [];
    } catch (error) {
        console.error('Failed to parse calendar overflow data', error);
        overflowData = [];
    }
    eventsEl.textContent = '';
    const isSafeEventUrl = (rawUrl) => {
        if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;
        try {
            const parsed = new URL(rawUrl, window.location.origin);
            return parsed.protocol === 'http:' || parsed.protocol === 'https:';
        } catch {
            return false;
        }
    };

    overflowData.forEach(evt => {
        const hasLink = isSafeEventUrl(evt.url);
        const cssClass = evt.cssClass || '';
        const tooltip = evt.tooltip || '';
        const title = evt.title || '';
        let el;
        if (hasLink) {
            el = document.createElement('a');
            el.href = evt.url;
            el.target = '_blank';
            el.rel = 'noopener noreferrer';
            el.className = `calendar-event block text-xs px-2 py-1 rounded-sm border-l-4 truncate cursor-pointer hover:translate-x-0.5 transition-all shadow-sm ${cssClass}`;
        } else {
            el = document.createElement('div');
            el.className = `calendar-event block text-xs px-2 py-1 rounded-sm border-l-4 truncate cursor-help transition-all shadow-sm ${cssClass}`;
            el.tabIndex = 0;
        }
        el.title = tooltip;
        const span = document.createElement('span');
        span.className = 'font-medium';
        span.textContent = title;
        el.appendChild(span);
        if (!hasLink && tooltip && tooltip !== title) {
            const details = document.createElement('span');
            details.className = 'sr-only';
            details.textContent = ` (${tooltip})`;
            el.appendChild(details);
        }
        eventsEl.appendChild(el);
    });

    // Position the popover using fixed coordinates from the button's bounding rect.
    // Prefer to open below-left, and flip left or up if near viewport edges.
    const POPOVER_WIDTH = 280;
    const POPOVER_EST_HEIGHT = 280;
    const MARGIN = 8;
    const btnRect = buttonEl.getBoundingClientRect();

    let top = btnRect.bottom + MARGIN;
    let left = btnRect.left;

    if (left + POPOVER_WIDTH > window.innerWidth - MARGIN) left = btnRect.right - POPOVER_WIDTH;
    if (left < MARGIN) left = MARGIN;
    if (top + POPOVER_EST_HEIGHT > window.innerHeight - MARGIN) top = btnRect.top - POPOVER_EST_HEIGHT - MARGIN;
    if (top < MARGIN) top = MARGIN;

    popover.style.top = `${top}px`;
    popover.style.left = `${left}px`;
    const previousCellId = popover.dataset.activeCell;
    if (previousCellId && previousCellId !== (buttonEl.dataset.cell || '')) {
        const prevBtn = document.querySelector(`button[data-cell="${previousCellId}"]`);
        if (prevBtn) prevBtn.setAttribute('aria-expanded', 'false');
    }

    popover.classList.remove('hidden');
    popover.dataset.activeCell = buttonEl.dataset.cell || '';
    buttonEl.setAttribute('aria-expanded', 'true');

    const closeBtn = popover.querySelector('button[aria-label="Close popover"]') || popover.querySelector('button');
    if (closeBtn && typeof closeBtn.focus === 'function') {
        closeBtn.focus();
    }
};

/**
 * Closes the calendar event popover and resets ARIA state on the trigger button.
 */
window.closeEventPopover = ({ returnFocus = true } = {}) => {
    const popover = document.getElementById('calendar-popover');
    if (!popover) return;

    // Reset the trigger button's ARIA state and optionally return focus
    let triggerBtn = null;
    const cellId = popover.dataset.activeCell;
    if (cellId) {
        triggerBtn = document.querySelector(`button[data-cell="${cellId}"]`);
        if (triggerBtn) triggerBtn.setAttribute('aria-expanded', 'false');
    }

    popover.classList.add('hidden');
    popover.dataset.activeCell = '';

    if (returnFocus && triggerBtn && typeof triggerBtn.focus === 'function') {
        triggerBtn.focus();
    }
};

/**
 * Multi-tag calendar filter. Pure: only touches event visibility and header text.
 * Button chip state is managed separately by _updateCalendarChips().
 * Called internally by toggleCalendarTag / clearCalendarFilter.
 */
window.filterCalendarMulti = function (tags) {
    var title = document.getElementById('cal-title');
    var subtitle = document.getElementById('cal-subtitle');
    var resetBtn = document.getElementById('cal-reset-btn');
    var selectedTags = Array.isArray(tags) ? tags.filter(Boolean) : [];

    applyCalendarEventFilter(selectedTags);

    if (selectedTags.length === 0) {
        if (title) {
            title.textContent = '';
            const prefix = document.createElement('span');
            prefix.className = 'text-accent';
            prefix.setAttribute('aria-hidden', 'true');
            prefix.textContent = './';
            title.appendChild(prefix);
            title.appendChild(document.createTextNode('Calendar'));
        }
        if (subtitle) {
            var defaultText = subtitle.getAttribute('data-default');
            subtitle.textContent = defaultText || 'Displaying schedule...';
        }
        if (resetBtn) resetBtn.style.display = 'none';
    } else {
        const tagSummary = selectedTags.join(', ');
        if (title) {
            title.textContent = '';
            const prefix = document.createElement('span');
            prefix.className = 'text-accent';
            prefix.setAttribute('aria-hidden', 'true');
            prefix.textContent = '#';
            title.appendChild(prefix);
            title.appendChild(document.createTextNode(tagSummary));
        }
        if (subtitle) {
            subtitle.textContent = '';
            subtitle.appendChild(document.createTextNode('Filtering by '));
            const tagSpan = document.createElement('span');
            tagSpan.className = 'text-text-main font-semibold';
            tagSpan.textContent = tagSummary;
            subtitle.appendChild(tagSpan);
            subtitle.appendChild(document.createTextNode('.'));
        }
        if (resetBtn) resetBtn.style.display = 'flex';
    }
};

// Calendar-local multi-select filter state (not persisted, not shared with global filter)
var _calendarSelectedTags = [];

function _updateCalendarChips() {
    document.querySelectorAll('.filter-btn').forEach(function (btn) {
        var tag = (btn.dataset.tag || '').toLowerCase();
        var active = _calendarSelectedTags.indexOf(tag) >= 0;
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        if (active) {
            btn.classList.add('bg-accent-dim', 'border-accent', 'text-accent', 'scale-105', 'shadow-lg');
            btn.classList.remove('bg-surface', 'border-border-muted', 'text-text-dim');
        } else {
            btn.classList.remove('bg-accent-dim', 'border-accent', 'text-accent', 'scale-105', 'shadow-lg');
            btn.classList.add('bg-surface', 'border-border-muted', 'text-text-dim');
        }
    });
}

window.toggleCalendarTag = function (tag) {
    if (!tag) return;
    var t = String(tag).toLowerCase();
    var idx = _calendarSelectedTags.indexOf(t);
    if (idx >= 0) {
        _calendarSelectedTags.splice(idx, 1);
    } else {
        _calendarSelectedTags.push(t);
    }
    filterCalendarMulti(_calendarSelectedTags.length > 0 ? _calendarSelectedTags : []);
    _updateCalendarChips();
};

window.clearCalendarFilter = function () {
    _calendarSelectedTags = [];
    filterCalendarMulti([]);
    _updateCalendarChips();
};

/**
 * INITIALIZE CALENDAR POPOVER BEHAVIOUR
 * Sets up document-level listeners for closing the popover on outside click or Escape.
 * Idempotent: safe to call multiple times or via auto-initialization.
 */
window.initCalendarExpansion = () => {
    if (document._calendarExpansionBound) return;
    document._calendarExpansionBound = true;

    // Close on click outside the popover (but not on a show-more-btn, which opens it)
    document.addEventListener('click', function (e) {
        const popover = document.getElementById('calendar-popover');
        if (!popover || popover.classList.contains('hidden')) return;

        const clickedInsidePopover = popover.contains(e.target);
        const clickedShowMore = e.target && typeof e.target.closest === 'function'
            ? e.target.closest('.show-more-btn')
            : null;
        if (!clickedInsidePopover && !clickedShowMore) {
            window.closeEventPopover({ returnFocus: false });
        }
    });

    const POPOVER_FOCUSABLE_SELECTOR = [
        'a[href]',
        'button:not([disabled])',
        'input:not([disabled])',
        'select:not([disabled])',
        'textarea:not([disabled])',
        '[tabindex]:not([tabindex="-1"])'
    ].join(', ');

    // Close on Escape key and trap Tab focus inside the open popover
    document.addEventListener('keydown', function (e) {
        const popover = document.getElementById('calendar-popover');
        if (!popover || popover.classList.contains('hidden')) return;

        if (e.key === 'Escape') {
            window.closeEventPopover();
            return;
        }

        if (e.key === 'Tab') {
            const focusables = Array.from(popover.querySelectorAll(POPOVER_FOCUSABLE_SELECTOR))
                .filter(el => !el.hasAttribute('hidden') && el.getAttribute('aria-hidden') !== 'true');
            if (focusables.length === 0) {
                e.preventDefault();
                return;
            }
            const first = focusables[0];
            const last = focusables[focusables.length - 1];
            const active = document.activeElement;

            if (e.shiftKey) {
                if (active === first || !popover.contains(active)) {
                    e.preventDefault();
                    last.focus();
                }
            } else if (active === last || !popover.contains(active)) {
                e.preventDefault();
                first.focus();
            }
        }
    });
};

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', window.initCalendarExpansion, { once: true });
} else {
    window.initCalendarExpansion();
}
