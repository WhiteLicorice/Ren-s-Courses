# B-069 — Wave 7 E2E calendar wait, console logging, evidence gating, and showcase empty-state nits

**Status:** DONE
**Severity:** Nice to have
**Source:** Wave 7 Ponytail audit on 2026-12-11.
**Depends on:** —

## Impact

Four minor test-runner and empty-state polish items were identified in the Wave 7 Lane 3 audit. None affect passing test assertions or normal user interactions.

## Evidence

- `tests/e2e/calendar.spec.js:127, 133-139, 141`: `previous month button changes the month label` reads `label.textContent()` while waiting on `el.innerText !== initial`, which differs immediately because `#month-label` applies `text-transform: uppercase`.
- `tests/e2e/calendar.spec.js:534, 555, 587`: `CALENDAR_TEXT_SIZES`, `CALENDAR_LABEL_CONTRAST`, and `CALENDAR_OVERFLOW` unconditionally dump full pretty-printed JSON reports via `console.log` on every Playwright run.
- `tests/e2e/badge-contrast.spec.js:286-312` and `tests/e2e/table-code.spec.js:110-128`: Evidence-capture tests execute full multi-viewport navigations even when `B006_EVIDENCE_DIR` and `B012_EVIDENCE_DIR` are unset.
- `wwwroot/js/showcase-filter.js:242-251`: Clicking `[data-showcase-toggle-all]` when active filters match zero projects still flips `allOpen` and toggles `.open` on hidden `<details>` sections (unlike `wwwroot/js/course-filter.js:222-227`).

## Why this does not block the current wave

All 18 Jest suites (`396/396` tests) and non-PDF Playwright assertions pass without regressions.

## Expected behavior

- Switch lines 127 and 141 in `tests/e2e/calendar.spec.js` to `label.innerText()`.
- Gate verbose diagnostic `console.log` dumps behind an environment flag or remove them.
- Skip evidence-capture tests when `B006_EVIDENCE_DIR` or `B012_EVIDENCE_DIR` is unset.
- Guard `toggleAllBtn` in `wwwroot/js/showcase-filter.js` when zero sections are visible.

## Promotion condition

Promote during the next maintenance pass on `tests/e2e/` or `wwwroot/js/showcase-filter.js`.

## Acceptance criteria

- `npm test` and `npm run test:e2e` pass with 0 regressions.

## Outcome

Resolved and verified on the `backlog` branch on 2026-12-11.
