# B-004 — Make the mobile table of contents usable by touch

**Status:** DONE
**Severity:** Should fix
**Source:** `audits/ponytail-audit.md` findings 11 and 12, `audits/impeccable-audit.md` finding 4.
**Depends on:** —

## Impact

Below 1280 px the desktop sidebar is hidden, so the collapsible table of contents is the only article navigation on a phone. Its links are small, and long headings lose their text.

## Evidence

- `wwwroot/js/toc.js:82` sets the list to `text-xs` with `gap-2`. Line `117` gives each link `block truncate` with no vertical padding.
- `wwwroot/js/toc.js:110-115` cuts each heading at 35 characters and puts the full text in `title`. A phone has no hover, so the full text is unreachable.
- The orchestrator reproduced this on 2026-11-10 in Chromium at 360 x 740 with touch emulation, against `output/` at commit `c13f018`. On `/articles/cmsc-124-act3` an opened link measured 262 x 16 at 12 px, and 4 links ended in "...". The context reported `(hover: none)`.
- The impeccable auditor measured 30 links of the same size on `/articles/cmsc-124-lab1`.
- `tests/e2e/toc.spec.js:20` mounts the harness at 1440 px by default (audit claim: no test mounts the mobile list).

## Expected behavior

On a phone each link shows the full heading, wraps if needed, and is easy to tap. The desktop sidebar may keep its truncation.

## Acceptance criteria

- [x] In the mobile list no link text ends in "..." and the accessible name is the full heading.
- [x] Each mobile link is at least 14 px text. Its tap height is at least 44 px, or at least 24 px with 8 px of spacing if the owner prefers a dense list. State which one you chose in `Outcome`.
- [x] The desktop sidebar at 1280 px and wider is unchanged.
- [x] A Playwright test mounts the TOC at 375 px and checks the full text and the link height.

## Verify

Measure at 360 x 740, 390 x 844, and 430 x 932 CSS pixels with touch emulation. Block the service worker in the test context. Run `npx playwright test tests/e2e/toc.spec.js` after `npm run build:e2e-site`, then `npm test`.

## Out of scope

Scroll-spy behavior.

## Started

Not started.

## Outcome

DONE 2026-11-11. The branch `b-004-mobile-toc` fast-forwarded onto `master` as `4d64213 fix: make the mobile table of contents usable by touch`, pushed to `origin/master` in `11d2738..e5d6325`. The gate counts are in `e5d6325 docs: record the merged gate counts`.

Merge review:

- Executor: `exec-b004`, DeepSeek V4.1 Flash in `cmdc`, worktree `SCRATCH/wt-b004`.
- Reviewer: Codex `gpt-6.1-sol` medium, PASS (`review-B-004.md`). No blocking finding. It corrected the count: the branch adds two tests, so the full suite moves by four.
- Red: `npx playwright test tests/e2e/toc.spec.js` EXIT=1, 3 failed and 42 passed. The new phone test failed on truncated text in Chromium, Firefox, and Edge.
- Green: 45 passed EXIT=0. Measurements at 360x740, 390x844, and 430x932 with touch emulation: 52 links, all 44 px high and 14 px text, 0 ellipsis endings, and the long heading wraps to two lines. Choice: 44 px, not the dense alternative.
- Master gates on `e5d6325`: Jest 12 suites and 223, .NET 271 with 0 skipped, Python 14, both fixture builds exit 0 with 0 unavailable, Playwright 326 passed. Workflow run `42982771014` green. Both `build-metadata.txt` files read `2026-11-11T07:53:27Z`, later than the push.
- The executor's first browser run passed because its edit had landed in the main checkout; it restored the main checkout with `git stash` and re-ran from the worktree. The red result above is from the re-run. The stash holds only a duplicate of its two files.

Limits:

- The test rejects literal trailing dots, not CSS ellipsis or clipping. A future regression that keeps full DOM text could escape it.
- The desktop check runs at 1440 px. The exact 1280 px boundary is inferred from unchanged source.
- A person must confirm a real phone tap and long-press on the deployed page.
