# B-002 — Measure the Playwright timeout again after the playback tests leave

**Status:** TODO
**Severity:** Nice to have
**Source:** `audits/ponytail-audit.md` finding 10. Status in the audit: INFERRED.
**Depends on:** B-001

## Impact

`playwright.config.js:33` sets a global 60-second timeout. Its only stated reason is the playback tests, which watch real 10-second holds. B-001 deletes those tests, so the reason no longer holds. A timeout that is too long hides a real hang for longer.

## Evidence

- `playwright.config.js:29-33` and `PLAYBOOK.md:275` give playback as the reason. Confirmed by file read.
- Inferred, not measured: the palette test at `tests/e2e/interactive-diagrams.spec.js:669-754` mounts eight diagram pages and may need more than 30 seconds.

## Expected behavior

The timeout has a measured reason. Either one full run shows that every test fits in 30 seconds and the value returns to the default, or the comment names the slowest remaining test and its measured time.

## Acceptance criteria

- [ ] One full `npm run test:e2e` run records the slowest test and its duration.
- [ ] The value and the comment in `playwright.config.js` agree with that measurement.
- [ ] `PLAYBOOK.md`, section Test Harness Traps, states the same reason.

## Verify

`npm run test:e2e`, twice in a row, with the chosen value. `TESTING.md:164-166` explains the Firefox contention failures. Run a failing spec alone before you call it a regression.

## Out of scope

Any change to the worker count.

## Started

Not started.

## Outcome

Not started.
