# B-038 — Wire calendar popover dismissal and fix case-insensitive course filtering

**Status:** DONE
**Severity:** Must fix
**Source:** Ponytail audit of 2026-12-11 at commit 04e2d00 (Findings #3, #4, #8)
**Depends on:** —

## Impact

Calendar `+N more` overflow popovers cannot be dismissed via outside click or Escape, uppercase/mixed-case course tags hide all events when filtered, and dead `window.filterCalendar` plus raw `innerHTML` remain in `calendar.js`.

## Evidence

- `wwwroot/js/calendar.js:285-302` and `wwwroot/js/site.js:7-19`: `initCalendarExpansion` has zero callers anywhere in the codebase.
- `Services/CalendarEventProvider.cs:107` vs `wwwroot/js/calendar.js:10-13,39,263-264`: C# emits original-case `tag-*` classes while JS searches lowercase.
- `wwwroot/js/calendar.js:61-95,237-240`: unused `window.filterCalendar` and unescaped `innerHTML` writes.

## Expected behavior

Outside clicks and Escape dismiss `#calendar-popover`, course filtering matches tags case-insensitively, dead `filterCalendar` is removed, and filter header updates use `textContent`.

## Acceptance criteria

- Call `window.initCalendarExpansion()` from `site.js` with duplicate-listener protection.
- Emit lowercase `tag-*` classes in `CalendarEventProvider.cs` and compare case-insensitively in `calendar.js`.
- Remove `window.filterCalendar` and replace `innerHTML` header updates with DOM `textContent`.
- Add Jest unit tests in `wwwroot/js/__tests__/calendar.test.js`.

## Verify

- `npm test`
- `dotnet test`

## Out of scope

Calendar visual redesign.

## Started

Not recorded.

## Outcome

Merged `task/B-038` onto `staging` (`41f320e`): auto-wired idempotent `initCalendarExpansion`, normalized `tag-*` classes lowercase, replaced `innerHTML` with safe DOM nodes, and removed dead `window.filterCalendar`. 36/36 calendar Jest tests passing.
