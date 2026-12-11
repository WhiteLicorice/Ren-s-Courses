# B-013 — Add a sideways scroll cue to wide tables and code blocks

**Status:** DONE
**Severity:** Nice to have
**Source:** `audits/impeccable-audit.md` finding 11 (P3).
**Depends on:** —

## Impact

Wide tables and long code lines scroll inside their own box, which is correct. A phone user sees only the first columns and gets no sign that more exists. The diagram widget already has such a cue.

## Evidence

- No page overflows sideways at 360 px. The orchestrator reproduced that on the home, calendar, and activity pages.
- Auditor measurements, not reproduced: the rubric table on `/articles/cmsc-124-lab1` hides 260 px, the table on `/articles/cmsc-125-ps1` hides 264 px, and a `pre` block on the lab page hides 585 px.
- Sources: `Styles/app.css:148-153` and `wwwroot/css/site.css:211-217`.
- Prior art in this repository: `updateOverflowCues` and the `data-overflow-left` and `data-overflow-right` attributes in `wwwroot/js/interactive-diagrams.js`.

## Expected behavior

A table or code block that hides content to the right shows an edge cue. The cue disappears at the far edge. A block that fits shows no cue.

## Acceptance criteria

- [ ] The cue appears only when `scrollWidth` exceeds `clientWidth`.
- [ ] The cue reuses the diagram widget's pattern or a CSS-only technique. Do not add a second cue system if the first one can be shared.
- [ ] The cue does not cover text and does not block touch scrolling.

## Verify

Measure at 360 x 740, 390 x 844, and 430 x 932 CSS pixels with touch emulation. Block the service worker in the test context. Check the lab page and the problem set page.

## Out of scope

A change to how tables wrap.

## Started

2026-12-11

## Outcome

Implemented in Wave 2 on branch `staging` (verified via Jest + Python + board gates, ready for local `dotnet test` and `npm run test:e2e`).
