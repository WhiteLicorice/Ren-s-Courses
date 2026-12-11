# B-005 — Make calendar agenda labels readable on a phone

**Status:** DONE
**Severity:** Should fix
**Source:** `audits/impeccable-audit.md` finding 1 (P1).
**Depends on:** —

## Impact

The calendar is where a student checks deadlines. The label that names the event type is 10 px and, in the light theme, fails the WCAG AA contrast minimum of 4.5 to 1.

## Evidence

- `Components/Pages/Calendar.razor:211` and `:218` render `<span class="text-[10px] opacity-75 block">`.
- The orchestrator reproduced this on 2026-11-10 in Chromium at 360 x 740 with touch emulation, against `output/` at commit `c13f018`. The calendar page held 47 visible 10 px spans. Light theme ratios: Progress 2.89, Defense 2.89, Deadline 3.13, Release 3.66. Dark theme ratios: 5.32 to 5.82, which pass.
- The auditor's light numbers were 2.88, 2.90, 3.14, and 3.48. The small differences come from the blend method.

## Expected behavior

The event type label is at least 12 px and at least 4.5 to 1 in both themes.

## Acceptance criteria

- [ ] No visible text on `/calendar/` is under 12 px at 360 px.
- [ ] Each event type label measures 4.5 to 1 or more in the light theme and in the dark theme.
- [ ] The agenda does not overflow sideways at 360 px.

## Verify

Measure at 360 x 740, 390 x 844, and 430 x 932 CSS pixels with touch emulation. Block the service worker in the test context. Measure the contrast with the element opacity included. Run `dotnet test tests/Ren.Courses.Tests/Ren.Courses.Tests.csproj` and the calendar spec in `tests/e2e`.

## Out of scope

The calendar grid layout.

## Started

Not started.

## Outcome

Not started.
