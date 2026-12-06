// course-filter.js
// Client-side material filters. Course tags and inferred Lab/Lec types share
// one apply pass, so the two filters combine with AND. State lives in
// localStorage. Blazor SSR renders the chips and data attributes.

var _selectedTags = [];
var _selectedTypes = [];
var FILTER_KEY = 'course-filter';
var TYPE_KEY = 'material-type-filter';

function _readStoredFilter() {
    try {
        var stored = localStorage.getItem(FILTER_KEY);
        if (stored) {
            var parsed = JSON.parse(stored);
            if (Array.isArray(parsed)) {
                return parsed.map(function (t) { return t.toLowerCase(); });
            }
        }
    } catch (e) { }
    return [];
}

function _readStoredTypes() {
    var stored;
    try { stored = localStorage.getItem(TYPE_KEY); } catch (e) { return []; }
    if (!stored) return [];

    var parsed;
    try { parsed = JSON.parse(stored); } catch (e) { parsed = stored; }
    if (typeof parsed === 'string') parsed = [parsed];
    if (!Array.isArray(parsed)) return [];

    var seen = [];
    return parsed
        .map(function (t) { return String(t).toLowerCase(); })
        .filter(function (t) {
            if (t !== 'lab' && t !== 'lec') return false;
            if (seen.indexOf(t) >= 0) return false;
            seen.push(t);
            return true;
        });
}

function _persist() {
    try { localStorage.setItem(FILTER_KEY, JSON.stringify(_selectedTags)); } catch (e) { }
}

function _persistTypes() {
    try { localStorage.setItem(TYPE_KEY, JSON.stringify(_selectedTypes)); } catch (e) { }
}

function _setChipActive(btn, active) {
    if (active) {
        btn.classList.add('bg-accent-dim', 'border-accent', 'text-accent', 'scale-105', 'shadow-lg');
        btn.classList.remove('border-border-muted', 'text-text-dim', 'bg-surface');
    } else {
        btn.classList.remove('bg-accent-dim', 'border-accent', 'text-accent', 'scale-105', 'shadow-lg');
        btn.classList.add('border-border-muted', 'text-text-dim', 'bg-surface');
    }
}

function _updateChips() {
    document.querySelectorAll('.course-filter-chip').forEach(function (btn) {
        var tag = (btn.dataset.tag || '').toLowerCase();
        _setChipActive(btn, _selectedTags.indexOf(tag) >= 0);
    });

    var clearBtn = document.getElementById('course-filter-clear');
    if (clearBtn) {
        clearBtn.style.display = _selectedTags.length > 0 ? 'inline-flex' : 'none';
    }
}

function _availableTypes() {
    var types = [];
    document.querySelectorAll('.material-type-chip').forEach(function (btn) {
        var type = (btn.dataset.type || '').toLowerCase();
        if (type && types.indexOf(type) < 0) types.push(type);
    });
    return types;
}

function _activeTypes() {
    var available = _availableTypes();
    return _selectedTypes.filter(function (type) {
        return available.indexOf(type) >= 0;
    });
}

function _updateTypeChips() {
    var activeTypes = _activeTypes();
    document.querySelectorAll('.material-type-chip').forEach(function (btn) {
        var type = (btn.dataset.type || '').toLowerCase();
        var active = activeTypes.indexOf(type) >= 0;
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        _setChipActive(btn, active);
    });

    var clearBtn = document.getElementById('material-type-filter-clear');
    if (clearBtn) {
        clearBtn.style.display = activeTypes.length > 0 ? 'inline-flex' : 'none';
    }
}

function _applyFilter() {
    // Course chips, type chips, or both may be present. A page with type chips
    // only (a course tag page) still filters.
    var hasCourseChips = document.querySelectorAll('.course-filter-chip').length > 0;
    var hasTypeChips = document.querySelectorAll('.material-type-chip').length > 0;
    if (!hasCourseChips && !hasTypeChips) return;

    var courseActive = _selectedTags.length > 0;
    var activeTypes = _activeTypes();

    document.querySelectorAll('[data-course-tags], [data-material-type]').forEach(function (el) {
        var courseMatch = true;
        if (courseActive) {
            var elTags = (el.getAttribute('data-course-tags') || '').toLowerCase().split(' ').filter(Boolean);
            courseMatch = _selectedTags.some(function (t) { return elTags.indexOf(t) >= 0; });
        }

        var elType = (el.getAttribute('data-material-type') || '').toLowerCase();
        var typeMatch = activeTypes.length === 0 || activeTypes.indexOf(elType) >= 0;

        el.style.display = courseMatch && typeMatch ? '' : 'none';
    });
}

window.initCourseFilter = function () {
    _selectedTags = _readStoredFilter();
    _selectedTypes = _readStoredTypes();
    _updateChips();
    _updateTypeChips();
    _applyFilter();
};

window.toggleCourseFilter = function (tag) {
    var t = tag.toLowerCase();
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

window.toggleMaterialType = function (type) {
    var t = (type || '').toLowerCase();
    if (t !== 'lab' && t !== 'lec') return;

    var idx = _selectedTypes.indexOf(t);
    if (idx >= 0) {
        _selectedTypes.splice(idx, 1);
    } else {
        _selectedTypes.push(t);
    }
    _persistTypes();
    _updateTypeChips();
    _applyFilter();
};

window.clearMaterialType = function () {
    _selectedTypes = [];
    _persistTypes();
    _updateTypeChips();
    _applyFilter();
};

// Auto-init on DOM ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', window.initCourseFilter);
} else {
    window.initCourseFilter();
}
