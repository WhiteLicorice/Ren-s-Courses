# B-065 — Wave 6 TESTING.md and DESIGN.md minor wording alignment nits

**Status:** DONE
**Severity:** Nice to have
**Source:** Wave 6 Impeccable docs and copy audit on 2026-12-11.
**Depends on:** —

## Impact

Four minor documentation details in `TESTING.md` and `DESIGN.md` drift slightly from exact code or CI command text without causing incorrect workflows.

## Evidence

- `TESTING.md:284`: Describes `DateTime.Parse(null)` instead of `ParseTermDate` throwing `InvalidOperationException` (wrapped in `TypeInitializationException`).
- `TESTING.md:24-25, 118`: Python gate commands omit `-B` used by CI and `tasks/README.md`.
- `TESTING.md:239`: Summarizes `check_conflict_markers.sh . Content` as one command instead of the two separate lines in `build-and-publish.yml:150-151`.
- `DESIGN.md:31`: Lists `-apple-system` in the sans-serif fallback stack while `Styles/app.css:56` defines `"Inter", "system-ui", "sans-serif"`.

## Expected behavior

- Align all four minor documentation references with the current implementation and CI workflows.

## Acceptance criteria

- `TESTING.md` and `DESIGN.md` match current code and CI invocations with zero Humanifier violations.

## Outcome

Resolved and verified on the `backlog` branch on 2026-12-11.
