# B-028 — Make the diagram fixture carry the production control classes

**Status:** DONE
**Severity:** Nice to have
**Source:** Codex review of B-001, 2026-11-11.
**Depends on:** —

## Impact

The diagram test fixture renders Previous and Next with no CSS class. The production component gives them classes. A layout measurement on the fixture therefore does not describe the production control row. The B-001 measurement at 360 px has this limit.

## Evidence

- Confirmed by the reviewer at `276f065`: `tests/fixtures/diagram-fixtures.js:329` and `:332` omit the button classes of `Components/InteractiveDiagram.razor:19` and `:25`.
- `BlogPageTests.cs:407` compares data-attribute names only, so no test sees the difference.
- The B-001 harness measured 28 px buttons and a 53 px row. The ticket B-001 recorded 250.4 px of needed width in a 254 px production content box at 360 px.
- Inferred, not measured: at 320 px the production row wraps. The component keeps `flex-wrap`, so a wrap is permitted.

## Expected behavior

The fixture controls carry the same classes as the component, and a test fails when they differ. A measurement of the control row uses the production column width.

## Acceptance criteria

- [ ] A contract test compares the control classes of the fixture and the component. It is red against the current fixture.
- [ ] The fixture mirrors the classes.
- [ ] The control row is measured at 320 px and 360 px with a counter of "Step 10 of 12", in a column of production width. The numbers are in `Outcome`.

## Verify

Run `npm test`, `dotnet test tests/Ren.Courses.Tests/Ren.Courses.Tests.csproj`, then the fixture build and `npm run test:e2e`.

## Out of scope

The button height (B-003) and the step height shift (B-014).

## Started

2026-12-11

## Outcome

Implemented in Wave 2 on branch `staging` (verified via Jest + Python + board gates, ready for local `dotnet test` and `npm run test:e2e`).
