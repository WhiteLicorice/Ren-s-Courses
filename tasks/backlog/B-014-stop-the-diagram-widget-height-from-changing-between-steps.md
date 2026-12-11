# B-014 — Stop the diagram widget height from changing between steps

**Status:** DONE
**Severity:** Should fix
**Source:** `audits/impeccable-audit.md` finding 16 (P3). The orchestrator raised the severity because existing code and documents claim the opposite.
**Depends on:** B-001

## Impact

When a reader taps Next, the content below the widget moves by up to 28 px on a phone. The code and the playbook both say that this cannot happen.

## Evidence

- `wwwroot/js/interactive-diagrams.js:716-734`: `reserveStepHeight` sets one `min-height` on every step so that step changes "never move the surrounding page".
- `PLAYBOOK.md:146` and `README.md:147` state the same guarantee.
- The orchestrator reproduced this on 2026-11-10 in Chromium at 360 x 740 with touch emulation, against `output/` at commit `c13f018`. Second widget on `/articles/cmsc-124-act3`, 4 steps. Widget heights per step: 602, 578, 606, 578. The stage stayed at 96 px. The document height moved with the widget.
- The auditor's numbers for the same widget were 602, 578, 606, 578.
- The cause is unknown. Hypotheses to test, none confirmed: the reservation runs before the web font loads, it measures at a different width than the final layout, or the scroll hint paragraph is hidden during measurement and shown later.
- The existing test "every step keeps the same widget height" (`tests/e2e/interactive-diagrams.spec.js:271-295`) passes, so it does not exercise this case. Find out why before you fix the code.

## Expected behavior

At 360, 390, and 430 px every step of a widget has the same height after initialization, on a real activity page.

## Acceptance criteria

- [ ] A failing test reproduces the 28 px difference first, with a fixture that matches the real page: step descriptions of different lengths and a scroll hint on some steps only.
- [ ] After the fix, the heights are equal for every step at all three widths.
- [ ] `PLAYBOOK.md`, section Interactive Diagrams, records the cause.

## Verify

Measure at 360 x 740, 390 x 844, and 430 x 932 CSS pixels with touch emulation. Block the service worker in the test context. Then `npm test` and the diagram spec in `tests/e2e`.

## Started

Not started.

## Outcome

Not started.
