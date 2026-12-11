# B-002 — Measure the Playwright timeout again after the playback tests leave

**Status:** DONE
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

- [x] One full `npm run test:e2e` run records the slowest test and its duration.
- [x] The value and the comment in `playwright.config.js` agree with that measurement.
- [x] `PLAYBOOK.md`, section Test Harness Traps, states the same reason.

## Verify

`npm run test:e2e`, twice in a row, with the chosen value. `TESTING.md:164-166` explains the Firefox contention failures. Run a failing spec alone before you call it a regression.

## Out of scope

Any change to the worker count.

## Started

2026-12-11 on branch `staging` (base commit `f67def9`).

## Outcome

Removed the 60-second global override in `playwright.config.js` (commit `ee50e4a`), restoring Playwright's 30-second default without changing the worker count, and updated `PLAYBOOK.md` under Test Harness Traps with the measured timings. Verified on merged `staging` (`721ad75`) with two consecutive full `npm run test:e2e` runs across `chromium`, `firefox`, and `mobile-chromium`:

- Run 1: 359 passed, 0 failed, 0 flaky, 0 skipped (256.0s total). Slowest test: `edge-cases.spec.js` installed-PWA offline startup check in Firefox at 9.65s, followed by `interactive-diagrams.spec.js` eight-diagram palette coverage in Firefox at 9.08s.
- Run 2: 359 passed, 0 failed, 0 flaky, 0 skipped (273.8s total). Slowest test: `edge-cases.spec.js` installed-PWA offline startup check in Firefox at 10.59s, followed by `interactive-diagrams.spec.js` eight-diagram palette coverage in Firefox at 9.61s.
- Unit and board gates on merged `staging`: 356/356 Jest tests across 17 suites, 411 passed / 0 failed / 6 depot-only skipped .NET tests, 97/97 Python utility tests, 11/11 board validator tests, and 54/54 valid board records.
