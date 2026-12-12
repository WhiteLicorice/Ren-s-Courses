# B-057 — Client JS, service worker, and Jest fixture polish nits

**Status:** DONE
**Severity:** Nice to have
**Source:** Wave 5 Ponytail Client JS and test audit on 2026-12-11.
**Depends on:** —

## Impact

Small defense-in-depth hardening, minor timer/style cleanup, and legacy `cmsc` test strings remain in client JS and Jest unit tests. None are user-facing bugs.

## Evidence

- `Offline/service-worker.template.js:119`: Add `Object.prototype.hasOwnProperty.call(hashes, entry)` for defense-in-depth during manifest hash validation.
- `Offline/service-worker.template.js:476-480`: Defer writing the repaired manifest to the active cache until missing resources finish caching.
- `wwwroot/js/keepandroidopen-banner.js:235-251`: Check dismissed `localStorage` state before injecting `<style>` into `document.head`.
- `wwwroot/js/code-features.js:79-82`: Clear any prior 2-second copy-button reset timer before scheduling a new timeout on rapid clicks.
- `wwwroot/js/calendar.js:156-164`: Default optional `evt.cssClass`, `evt.tooltip`, and `evt.title` fields with `|| ''`.
- `wwwroot/js/__tests__/offline-status.test.js:17,43-48`: Remove unused `tooltipController` variable and cleanup block.
- `wwwroot/js/__tests__/faq.test.js`: Rename legacy `q-what-is-cmsc` and `course=cmsc11` synthetic strings to `fixture-*` identifiers.

## Expected behavior

- All seven minor JS, service worker, and Jest cleanup items are applied cleanly.

## Acceptance criteria

- `npx jest` and Playwright E2E suites pass with 0 failures.

## Outcome

Resolved and verified on the `backlog` branch on 2026-12-11.
