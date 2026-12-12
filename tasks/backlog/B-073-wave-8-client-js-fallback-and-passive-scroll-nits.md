# B-073 — Wave 8 client JS fallback and passive scroll listener nits

**Status:** DONE
**Severity:** Nice to have
**Source:** Wave 8 Ponytail client JS audit on 2026-12-11.
**Depends on:** —

## Impact

One fallback branch in Prism stylesheet resolution is unreachable and one diagram viewport scroll listener omits `{ passive: true }`. Neither causes runtime errors or test failures.

## Evidence

- `wwwroot/js/theme.js:168-171`: `link.getAttribute('href')` after `` `css/prism-${scheme}.css` `` is unreachable because the template literal is always truthy.
- `wwwroot/js/interactive-diagrams.js:1018-1020`: `step.viewport.addEventListener('scroll', ...)` omits `{ passive: true }`, unlike sibling scroll listeners at `interactive-diagrams.js:1211` and `code-features.js:121`.

## Why this does not block the current wave

All 18 Jest suites (`396/396` tests) pass without regressions.

## Expected behavior

- Remove the dead `link.getAttribute('href')` fallback branch in `wwwroot/js/theme.js:168-171`.
- Pass `{ passive: true }` to `step.viewport.addEventListener('scroll', ...)` in `wwwroot/js/interactive-diagrams.js:1018-1020`.

## Promotion condition

Promote during the next maintenance pass on `wwwroot/js/`.

## Acceptance criteria

- `npm test` passes with 0 failures.

## Outcome

Resolved and verified on the `backlog` branch on 2026-12-11.
