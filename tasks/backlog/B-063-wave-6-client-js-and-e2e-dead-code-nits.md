# B-063 — Wave 6 client JS and E2E dead code and unused import nits

**Status:** DONE
**Severity:** Nice to have
**Source:** Wave 6 Ponytail client JS, Jest, and Playwright audit on 2026-12-11.
**Depends on:** —

## Impact

Commented-out dead code in the table-of-contents builder and an unused fixture import in one E2E spec add minor maintenance noise without affecting runtime behavior.

## Evidence

- `wwwroot/js/toc.js:110-114`: Commented-out `tocHeader` creation block.
- `tests/e2e/table-code.spec.js:7`: Imports `CELL_CODE` without referencing it.

## Expected behavior

- Remove the commented-out `tocHeader` block in `wwwroot/js/toc.js`.
- Remove the unused `CELL_CODE` import from `tests/e2e/table-code.spec.js`.

## Acceptance criteria

- `npm test` and `npm run test:e2e` pass with 0 failures.

## Outcome

Resolved and verified on the `backlog` branch on 2026-12-11.
