# B-009 — Show the offline status explanation on touch

**Status:** IN PROGRESS
**Severity:** Nice to have
**Source:** `audits/ponytail-audit.md` finding 14 (INFERRED), `audits/impeccable-audit.md` finding 10.
**Depends on:** —

## Impact

The navbar badge shows a spinner, a check, or an X. Its explanation is a tooltip that needs hover or keyboard focus. A sighted phone user sees an icon with no meaning, and a tap starts an update or repair action.

## Evidence

- `wwwroot/css/site.css:174-178` shows `.offline-status-tooltip` only on `:hover` and `:focus-visible`. Confirmed by file read.
- The orchestrator reproduced this on 2026-11-10 in Chromium at 360 x 740 with touch emulation, against `output/` at commit `c13f018`. The phone context reports `(hover: none)`. The badge measured 32 x 32.
- `wwwroot/js/site.js:397-401` runs the action on click (audit claim, not checked again).
- Not measured by anyone: whether a tap makes the tooltip visible in a real mobile browser.

## Expected behavior

A touch user can read what the badge state means before or while the action runs. Screen reader behavior stays as it is.

## Acceptance criteria

- [ ] After a tap on the badge in a touch context, the explanation text is visible.
- [ ] The `aria-label` still matches the visible text.
- [ ] The tooltip does not cover the menu button at 360 px.

## Verify

Use a Playwright context with `hasTouch: true` and `page.tap`. Read `PLAYBOOK.md`, section Service Worker, first. The badge states depend on the worker, so do not block the service worker for this check.

## Out of scope

The service worker update logic.

## Started

Not started.

## Outcome

Not started.
