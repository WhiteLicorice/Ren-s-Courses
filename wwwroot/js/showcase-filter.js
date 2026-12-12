// showcase-filter.js
// Client-side two-axis (School Year x Course) multi-select filter for the
// Student Showcase (/projects and /projects/{TagName}).
// Blazor SSR renders all School Year <details> sections, project <article>
// items, and filter chips. This script wires interactive multi-select filtering,
// cross-filtered live counts, expand/collapse all, reset, and empty state.

(function (global) {
    'use strict';

    var ACTIVE_CHIP_CLASSES = ['bg-accent', 'border-accent', 'text-accent-contrast', 'font-semibold'];
    var INACTIVE_CHIP_CLASSES = ['bg-bg-base', 'border-border-muted', 'text-text-main', 'font-medium'];
    var ACTIVE_COUNT_CLASSES = ['bg-transparent', 'border', 'border-accent-contrast/40', 'text-accent-contrast'];
    var INACTIVE_COUNT_CLASSES = ['bg-surface-hover', 'text-text-dim'];

    function normalize(value) {
        return (value || '').trim().toLowerCase();
    }

    function formatProjectCount(count) {
        return count + ' ' + (count === 1 ? 'project' : 'projects');
    }

    function parseCourses(attrValue) {
        return (attrValue || '')
            .split('|')
            .map(function (c) { return c.trim(); })
            .filter(Boolean);
    }

    function setChipVisualState(button, isActive) {
        button.setAttribute('aria-pressed', String(isActive));
        var addList = isActive ? ACTIVE_CHIP_CLASSES : INACTIVE_CHIP_CLASSES;
        var removeList = isActive ? INACTIVE_CHIP_CLASSES : ACTIVE_CHIP_CLASSES;
        removeList.forEach(function (cls) { button.classList.remove(cls); });
        addList.forEach(function (cls) { button.classList.add(cls); });

        var countEl = button.querySelector('[data-chip-count]');
        if (countEl) {
            var countAdd = isActive ? ACTIVE_COUNT_CLASSES : INACTIVE_COUNT_CLASSES;
            var countRemove = isActive ? INACTIVE_COUNT_CLASSES : ACTIVE_COUNT_CLASSES;
            countRemove.forEach(function (cls) { countEl.classList.remove(cls); });
            countAdd.forEach(function (cls) { countEl.classList.add(cls); });
        }
    }

    function initShowcaseFilter(rootElement) {
        var root = rootElement || document.querySelector('[data-showcase-root]');
        if (!root) return null;

        // Avoid double-binding listeners if called multiple times on the same DOM node.
        if (root.dataset.showcaseInitialized === 'true' && root._showcaseApi) {
            return root._showcaseApi;
        }

        var yearChips = Array.prototype.slice.call(root.querySelectorAll('[data-showcase-year]'));
        var courseChips = Array.prototype.slice.call(root.querySelectorAll('[data-showcase-course]'));
        var yearSections = Array.prototype.slice.call(root.querySelectorAll('[data-showcase-year-section]'));
        var projectEls = Array.prototype.slice.call(root.querySelectorAll('[data-showcase-project]'));
        var countEl = root.querySelector('[data-showcase-count]');
        var emptyEl = root.querySelector('[data-showcase-empty]');
        var resetBtn = root.querySelector('[data-showcase-reset]');
        var toggleAllBtn = root.querySelector('[data-showcase-toggle-all]');

        var projects = projectEls.map(function (el) {
            var rawCourses = parseCourses(el.getAttribute('data-courses'));
            return {
                el: el,
                year: normalize(el.getAttribute('data-year')),
                coursesDisplay: rawCourses,
                courses: rawCourses.map(normalize)
            };
        });

        var selectedYears = new Set();
        var selectedCourses = new Set();
        var allOpen = true;

        // Pre-select course filter when arriving via /projects/{TagName}.
        var initialCourse = normalize(root.getAttribute('data-initial-course'));
        if (initialCourse) {
            selectedCourses.add(initialCourse);
        }

        function matchesCourse(project) {
            if (selectedCourses.size === 0) return true;
            return project.courses.some(function (course) {
                return selectedCourses.has(course);
            });
        }

        function matchesYear(project) {
            if (selectedYears.size === 0) return true;
            return selectedYears.has(project.year);
        }

        function syncToggleAllButton() {
            if (!toggleAllBtn) return;
            var visibleSections = yearSections.filter(function (section) {
                return !section.hidden && !section.classList.contains('hidden');
            });
            if (visibleSections.length > 0) {
                allOpen = visibleSections.some(function (section) { return section.open; });
            }
            toggleAllBtn.textContent = allOpen ? 'Collapse all' : 'Expand all';
            toggleAllBtn.setAttribute('aria-expanded', String(allOpen));
        }

        function render() {
            // 1. Update Year chips (cross-filtered by active Course selection)
            var totalForYearAll = projects.filter(matchesCourse).length;
            yearChips.forEach(function (btn) {
                var val = normalize(btn.getAttribute('data-showcase-year'));
                var countBadge = btn.querySelector('[data-chip-count]');
                if (val === 'all') {
                    setChipVisualState(btn, selectedYears.size === 0);
                    if (countBadge) countBadge.textContent = String(totalForYearAll);
                } else {
                    var count = projects.filter(function (p) {
                        return p.year === val && matchesCourse(p);
                    }).length;
                    setChipVisualState(btn, selectedYears.has(val));
                    if (countBadge) countBadge.textContent = String(count);
                }
            });

            // 2. Update Course chips (cross-filtered by active Year selection)
            var totalForCourseAll = projects.filter(matchesYear).length;
            courseChips.forEach(function (btn) {
                var val = normalize(btn.getAttribute('data-showcase-course'));
                var countBadge = btn.querySelector('[data-chip-count]');
                if (val === 'all') {
                    setChipVisualState(btn, selectedCourses.size === 0);
                    if (countBadge) countBadge.textContent = String(totalForCourseAll);
                } else {
                    var count = projects.filter(function (p) {
                        return matchesYear(p) && p.courses.indexOf(val) >= 0;
                    }).length;
                    setChipVisualState(btn, selectedCourses.has(val));
                    if (countBadge) countBadge.textContent = String(count);
                }
            });

            // 3. Update project visibility and per-year sections
            var totalVisible = 0;
            yearSections.forEach(function (section) {
                var sectionProjectEls = Array.prototype.slice.call(
                    section.querySelectorAll('[data-showcase-project]')
                );
                var visibleInSection = 0;
                var visibleCoursesDisplay = [];
                var seenCourses = new Set();

                sectionProjectEls.forEach(function (el) {
                    var proj = projects.find(function (p) { return p.el === el; });
                    if (!proj) return;
                    var isVisible = matchesYear(proj) && matchesCourse(proj);
                    el.hidden = !isVisible;
                    el.classList.toggle('hidden', !isVisible);
                    if (isVisible) {
                        visibleInSection += 1;
                        totalVisible += 1;
                        proj.coursesDisplay.forEach(function (cDisplay) {
                            var key = normalize(cDisplay);
                            if (!seenCourses.has(key)) {
                                seenCourses.add(key);
                                visibleCoursesDisplay.push(cDisplay);
                            }
                        });
                    }
                });

                var showSection = visibleInSection > 0;
                section.hidden = !showSection;
                section.classList.toggle('hidden', !showSection);

                if (showSection) {
                    var sectionCountEl = section.querySelector('[data-showcase-section-count]');
                    if (sectionCountEl) {
                        sectionCountEl.textContent = formatProjectCount(visibleInSection);
                    }
                    var sectionCoursesEl = section.querySelector('[data-showcase-section-courses]');
                    if (sectionCoursesEl && visibleCoursesDisplay.length > 0) {
                        sectionCoursesEl.textContent = visibleCoursesDisplay.join(' · ');
                    }
                }
            });

            // 4. Update total live count & empty state
            if (countEl) {
                countEl.textContent = formatProjectCount(totalVisible);
            }
            if (emptyEl) {
                var isEmpty = totalVisible === 0;
                emptyEl.hidden = !isEmpty;
                emptyEl.classList.toggle('hidden', !isEmpty);
            }

            syncToggleAllButton();
        }

        // Bind year chip clicks
        yearChips.forEach(function (btn) {
            btn.addEventListener('click', function () {
                var val = normalize(btn.getAttribute('data-showcase-year'));
                if (val === 'all') {
                    selectedYears.clear();
                } else if (selectedYears.has(val)) {
                    selectedYears.delete(val);
                } else {
                    selectedYears.add(val);
                }
                render();
            });
        });

        // Bind course chip clicks
        courseChips.forEach(function (btn) {
            btn.addEventListener('click', function () {
                var val = normalize(btn.getAttribute('data-showcase-course'));
                if (val === 'all') {
                    selectedCourses.clear();
                } else if (selectedCourses.has(val)) {
                    selectedCourses.delete(val);
                } else {
                    selectedCourses.add(val);
                }
                render();
            });
        });

        // Bind reset button
        if (resetBtn) {
            resetBtn.addEventListener('click', function () {
                selectedYears.clear();
                selectedCourses.clear();
                render();
            });
        }

        // Bind collapse/expand all button
        if (toggleAllBtn) {
            toggleAllBtn.addEventListener('click', function () {
                var visibleSections = yearSections.filter(function (section) {
                    return !section.hidden && !section.classList.contains('hidden');
                });
                if (visibleSections.length === 0) return;
                allOpen = !allOpen;
                yearSections.forEach(function (section) {
                    section.open = allOpen;
                });
                toggleAllBtn.textContent = allOpen ? 'Collapse all' : 'Expand all';
                toggleAllBtn.setAttribute('aria-expanded', String(allOpen));
            });
        }

        // Keep toggle-all label in sync if a user manually toggles individual <details>
        yearSections.forEach(function (section) {
            section.addEventListener('toggle', syncToggleAllButton);
        });

        render();

        var api = {
            render: render,
            getSelectedYears: function () { return Array.from(selectedYears); },
            getSelectedCourses: function () { return Array.from(selectedCourses); }
        };

        root.dataset.showcaseInitialized = 'true';
        root._showcaseApi = api;
        return api;
    }

    global.initShowcaseFilter = initShowcaseFilter;

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = {
            initShowcaseFilter: initShowcaseFilter,
            formatProjectCount: formatProjectCount
        };
    }

    if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', function () {
                initShowcaseFilter();
            });
        } else {
            initShowcaseFilter();
        }
    }
})(typeof window !== 'undefined' ? window : globalThis);
