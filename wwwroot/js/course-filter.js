// course-filter.js
// Client-side multi-select course filter with Moodle-style collapsible section
// visibility, live counts, and Collapse all / Expand all support.
// State lives in localStorage; Blazor SSR renders the chip buttons, sections,
// and data-course-tags attributes on filterable elements.

var _selectedTags = [];
var FILTER_KEY = 'course-filter';

var ACTIVE_CHIP_CLASSES = ['bg-accent', 'border-accent', 'text-accent-contrast', 'font-semibold'];
var INACTIVE_CHIP_CLASSES = ['bg-bg-base', 'border-border-muted', 'text-text-main', 'font-medium'];
var ACTIVE_COUNT_CLASSES = ['bg-transparent', 'border', 'border-accent-contrast/40', 'text-accent-contrast'];
var INACTIVE_COUNT_CLASSES = ['bg-surface-hover', 'text-text-dim'];

function _normalizeTag(tag) {
    return String(tag || '').trim().toLowerCase();
}

function _formatCount(count, singular, plural) {
    return count + ' ' + (count === 1 ? singular : plural);
}

function _readStoredFilter() {
    try {
        var stored = localStorage.getItem(FILTER_KEY);
        if (stored) {
            var parsed = JSON.parse(stored);
            if (Array.isArray(parsed)) {
                var deduped = [];
                parsed.forEach(function (t) {
                    var normalized = _normalizeTag(t);
                    if (normalized && deduped.indexOf(normalized) < 0) {
                        deduped.push(normalized);
                    }
                });
                return deduped;
            }
        }
    } catch (e) { }
    return [];
}

function _persist() {
    try { localStorage.setItem(FILTER_KEY, JSON.stringify(_selectedTags)); } catch (e) { }
}

function _setChipVisualState(btn, isActive) {
    btn.setAttribute('aria-pressed', String(isActive));
    var addList = isActive ? ACTIVE_CHIP_CLASSES : INACTIVE_CHIP_CLASSES;
    var removeList = isActive ? INACTIVE_CHIP_CLASSES : ACTIVE_CHIP_CLASSES;
    removeList.forEach(function (cls) { btn.classList.remove(cls); });
    addList.forEach(function (cls) { btn.classList.add(cls); });

    var countEl = btn.querySelector('[data-chip-count]');
    if (countEl) {
        var countAdd = isActive ? ACTIVE_COUNT_CLASSES : INACTIVE_COUNT_CLASSES;
        var countRemove = isActive ? INACTIVE_COUNT_CLASSES : ACTIVE_COUNT_CLASSES;
        countRemove.forEach(function (cls) { countEl.classList.remove(cls); });
        countAdd.forEach(function (cls) { countEl.classList.add(cls); });
    }
}

function _updateChips() {
    var allBtn = document.querySelector('[data-course-all]');
    if (allBtn) {
        _setChipVisualState(allBtn, _selectedTags.length === 0);
    }

    document.querySelectorAll('.course-filter-chip').forEach(function (btn) {
        var tag = _normalizeTag(btn.dataset.tag || btn.getAttribute('data-tag'));
        var active = _selectedTags.indexOf(tag) >= 0;
        _setChipVisualState(btn, active);
    });

    var clearBtn = document.getElementById('course-filter-clear');
    if (clearBtn) {
        clearBtn.style.display = _selectedTags.length > 0 ? 'inline-flex' : 'none';
    }
}

function _syncToggleAllButton() {
    if (typeof document === 'undefined' || !document) return;
    var toggleBtn = document.querySelector('[data-materials-toggle-all]');
    if (!toggleBtn) return;

    var sections = Array.prototype.slice.call(document.querySelectorAll('[data-course-section]'));
    var visibleSections = sections.filter(function (section) {
        return !section.hidden && section.style.display !== 'none';
    });

    var anyOpen = visibleSections.length === 0
        ? true
        : visibleSections.some(function (section) { return Boolean(section.open); });

    toggleBtn.textContent = anyOpen ? 'Collapse all' : 'Expand all';
    toggleBtn.setAttribute('aria-expanded', String(anyOpen));
}

function _bindSectionListeners() {
    document.querySelectorAll('[data-course-section]').forEach(function (section) {
        if (section.dataset.courseSectionBound === 'true') return;
        section.dataset.courseSectionBound = 'true';
        section.addEventListener('toggle', _syncToggleAllButton);
    });
}

function _updateSectionsAndCounts() {
    var sections = document.querySelectorAll('[data-course-section]');
    var totalVisible = 0;

    if (sections.length > 0) {
        sections.forEach(function (section) {
            var rows = section.querySelectorAll('[data-course-tags]');
            var visibleInSection = 0;

            rows.forEach(function (row) {
                if (row.style.display !== 'none' && !row.hidden) {
                    visibleInSection += 1;
                }
            });

            totalVisible += visibleInSection;
            var showSection = visibleInSection > 0;
            section.style.display = showSection ? '' : 'none';
            section.hidden = !showSection;

            var sectionCountEl = section.querySelector('[data-course-section-count]');
            if (sectionCountEl) {
                sectionCountEl.textContent = _formatCount(visibleInSection, 'item', 'items');
            }
        });
    } else {
        document.querySelectorAll('[data-course-tags]').forEach(function (el) {
            if (el.style.display !== 'none' && !el.hidden) {
                totalVisible += 1;
            }
        });
    }

    var totalCountEl = document.querySelector('[data-materials-count]');
    if (totalCountEl) {
        totalCountEl.textContent = _formatCount(totalVisible, 'material', 'materials');
    }

    var emptyEl = document.querySelector('[data-materials-empty]');
    if (emptyEl) {
        var isEmpty = totalVisible === 0;
        emptyEl.hidden = !isEmpty;
        emptyEl.classList.toggle('hidden', !isEmpty);
    }

    _syncToggleAllButton();
}

function _applyFilter() {
    // Only filter pages that render CourseFilter chips; other pages (Materials/{tag}, etc.) are unaffected.
    if (document.querySelectorAll('.course-filter-chip').length === 0) {
        _syncToggleAllButton();
        return;
    }

    var active = _selectedTags.length > 0;

    document.querySelectorAll('[data-course-tags]').forEach(function (el) {
        if (!active) {
            el.style.display = '';
            el.hidden = false;
            return;
        }
        var elTags = (el.getAttribute('data-course-tags') || '')
            .toLowerCase()
            .split(/\s+/)
            .filter(Boolean);
        var matches = _selectedTags.some(function (t) { return elTags.indexOf(t) >= 0; });
        el.style.display = matches ? '' : 'none';
        el.hidden = !matches;
    });

    _updateSectionsAndCounts();
}

window.initCourseFilter = function () {
    var stored = _readStoredFilter();
    var chips = document.querySelectorAll('.course-filter-chip');
    if (chips.length > 0) {
        var available = {};
        chips.forEach(function (btn) {
            var tag = _normalizeTag(btn.dataset.tag || btn.getAttribute('data-tag'));
            if (tag) available[tag] = true;
        });
        _selectedTags = stored.filter(function (tag) { return Boolean(available[tag]); });
    } else {
        _selectedTags = stored;
    }
    _bindSectionListeners();
    _updateChips();
    _applyFilter();
};

window.toggleCourseFilter = function (tag) {
    var t = _normalizeTag(tag);
    if (!t) return;

    var idx = _selectedTags.indexOf(t);
    if (idx >= 0) {
        _selectedTags.splice(idx, 1);
    } else {
        _selectedTags.push(t);
    }
    _persist();
    _updateChips();
    _applyFilter();
};

window.clearCourseFilter = function () {
    _selectedTags = [];
    _persist();
    _updateChips();
    _applyFilter();
};

window.toggleAllCourseSections = function () {
    var sections = Array.prototype.slice.call(document.querySelectorAll('[data-course-section]'));
    var visibleSections = sections.filter(function (section) {
        return !section.hidden && section.style.display !== 'none';
    });
    if (visibleSections.length === 0) return;

    var anyOpen = visibleSections.some(function (section) { return Boolean(section.open); });
    var nextOpen = !anyOpen;

    sections.forEach(function (section) {
        section.open = nextOpen;
    });

    _syncToggleAllButton();
};

// Auto-init on DOM ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', window.initCourseFilter);
} else {
    window.initCourseFilter();
}
