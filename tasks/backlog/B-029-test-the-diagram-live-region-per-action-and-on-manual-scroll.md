# B-029 — Test the diagram live region per action and on manual scroll

**Status:** DONE
**Severity:** Nice to have
**Source:** Codex review of B-001, 2026-11-11.
**Depends on:** —

## Impact

The step status is an `aria-live` region. One Jest case counts the total of writes over three manual steps. Two errors that cancel each other pass it. No test proves that a manual scroll writes nothing. A deleted playback test held that invariant for automatic scroll.

## Evidence

- Confirmed by the reviewer at `276f065`: `wwwroot/js/__tests__/interactive-diagrams.test.js:489` asserts a total of three mutation records.
- The scroll listener at `wwwroot/js/interactive-diagrams.js:974` updates the overflow cues only. The reviewer found no runtime defect.

## Expected behavior

The test asserts one write after each navigation action, and no write after several scroll events.

## Acceptance criteria

- [ ] The case asserts exactly one mutation after each of Next, Next, and Previous.
- [ ] The case sends several scroll events and asserts zero more mutations.
- [ ] A temporary status write in the scroll listener makes the case fail. Record that red run, then remove the write.

## Verify

Run `npm test`.

## Out of scope

Any change to the widget script.

## Started

Not started.

## Outcome

Not started.
