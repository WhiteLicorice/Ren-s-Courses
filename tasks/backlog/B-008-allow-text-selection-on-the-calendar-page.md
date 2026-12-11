# B-008 — Allow text selection on the calendar page

**Status:** DONE
**Severity:** Should fix
**Source:** `audits/ponytail-audit.md` finding 13.
**Depends on:** —

## Impact

A phone user copies a date or an event title by long-press. The calendar page turns selection off for its whole content.

## Evidence

- `Components/Pages/Calendar.razor:10` puts `select-none` on the page root.
- The orchestrator reproduced this on 2026-11-10 in Chromium at 360 x 740 with touch emulation, against `output/` at commit `c13f018`. The computed `user-select` of that element is `none`.
- Unknown: why the class was added. Read `git log -S"select-none" -- Components/Pages/Calendar.razor` before you remove it. A drag or swipe gesture may depend on it.

## Expected behavior

A reader can select and copy event text. If a gesture needs `select-none`, only the element that owns the gesture carries it.

## Acceptance criteria

- [x] The reason for the class is recorded in `Outcome`, from Git history.
- [x] Event titles and dates on `/calendar/` have a computed `user-select` other than `none`.
- [x] Month navigation and the filter chips still work by touch.

## Verify

Long-press an event title in a touch-emulated browser, or check the computed style. Run the calendar spec in `tests/e2e`.

## Started

Not started.

## Outcome

DONE 2026-11-11. The branch `b-008-calendar-select` was squash merged as `433c98c fix: let readers select calendar text`, pushed to `origin/master` in `11d2738..e5d6325`.

The class came from `a61800f feat: calendar!`. Its message states no reason. No gesture handler needs it: `wwwroot/js/calendar.js` has no drag or horizontal swipe, and `scrollbars.js` does not depend on selection. The class only blocked copying a title or a date. It was removed from the page root in `Components/Pages/Calendar.razor:10`, and no child sets it.

Merge review:

- Executor: `exec-b008`, DeepSeek V4.1 Flash in `cmdc`, worktree `SCRATCH/wt-b008`.
- Reviewer: Codex `gpt-6.1-sol` medium, PASS (`review-B-008.md`). No blocking finding. It corrected the count: the branch adds two tests, four full-suite cases.
- Red: calendar spec EXIT=1, 2 failed and 46 passed. Chromium and msedge computed `user-select: none` on an event title. Firefox passed because it reports `auto` on descendants, so Firefox cannot detect this defect.
- Green: 48 passed EXIT=0 in three projects, and `output-e2e/calendar/index.html` held 0 `select-none`. Touch month navigation and the filter chip passed in all three projects.
- Master gates on `e5d6325`: Jest 223, .NET 271 with 0 skipped, Python 14, both fixture builds exit 0 with 0 unavailable, Playwright 326 passed. Same workflow and live build as B-004.

Limits:

- Firefox does not detect the old defect. The defect signal comes from Chromium and msedge.
- Desktop and popover selection are inferred from the removed root class and unchanged children. The test measured the mobile title and date.
- Native long-press and clipboard copying on a real phone need a person.
- A custom event class in the content can still set its own selection rule.
