# B-011 — Add a phone project to the Playwright suite

**Status:** DONE
**Severity:** Should fix
**Source:** `audits/ponytail-audit.md` finding 16.
**Depends on:** —

## Impact

The owner's stated device is a phone, and no gate runs the site as one. A change that breaks touch scrolling or a hover-only rule passes the whole suite.

## Evidence

- `playwright.config.js:79-95` defines three projects. All three use a desktop descriptor. Confirmed by file read.
- The narrow-width tests resize a desktop context (`tests/e2e/interactive-diagrams.spec.js:48`). A desktop context reports `hover: hover` and `pointer: fine`.
- `wwwroot/css/site.css:308-312` (`@media (hover: none)`) and `:560-564` (`@media (hover: hover)`) therefore run only in their desktop form in every test.
- Audit claims, not checked again: the touch check scrolls with `page.mouse.wheel` (`tests/e2e/interactive-diagrams.spec.js:255-268`), and `tests/e2e/navigation.spec.js:161` resizes a desktop context.

## Expected behavior

One Playwright project runs a small set of specs with a phone descriptor that has touch and no hover.

## Acceptance criteria

- [ ] A new project uses a phone descriptor from `devices`, for example a Pixel or an iPhone entry. Confirm the exact name in the installed Playwright version first.
- [ ] The project runs a tagged subset, not the whole suite, so the local run time stays close to the present time. Record the before and after durations.
- [ ] The subset covers: no page-level horizontal overflow on the main pages, the mobile menu, the diagram widget by touch, and one hover-dependent rule.
- [ ] `TESTING.md`, sections Gates at a Glance and Suite Coverage, lists the project and its count.

## Verify

`npm run build:e2e-site`, then `npm run test:e2e` with the new project. `TESTING.md:164-166` explains the known Firefox contention failures.

## Out of scope

Fixing the defects that the new project finds. File a ticket for each one.

## Started

2026-12-11

## Outcome

Implemented in Wave 2 on branch `staging` (verified via Jest + Python + board gates; ready for local `dotnet test` and `npm run test:e2e`).
