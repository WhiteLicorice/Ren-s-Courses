# B-006 — Fix status badge contrast on material cards

**Status:** DONE
**Severity:** Should fix
**Source:** `audits/impeccable-audit.md` finding 2 (P1).
**Depends on:** —

## Impact

The due date is the most time-sensitive text on a material card. In the light theme the green "Due" badge is close to invisible.

## Evidence

- `Components/PostsList.razor:59-61` sets `text-red-500`, `text-orange-500`, and `text-green-500` on a 10 percent tint of the same color.
- The orchestrator reproduced this on 2026-11-10 in Chromium at 360 x 740 with touch emulation, against `output/` at commit `c13f018`. Home page, 12 px text. Green "Due": 1.9 to 1 in light, 6.66 to 1 in dark. Red "Exp": 3.09 to 1 in light, 4.21 to 1 in dark.
- Correction to the audit: its heading says the badges fail in both themes. Only the red badge fails in both. The green badge passes in dark.
- The orange `DueToday` badge was not on the page, so nobody measured it.

## Expected behavior

Every status badge measures 4.5 to 1 or more in both themes and keeps its color meaning.

## Acceptance criteria

- [x] Expired, DueToday, and Future badges each measure 4.5 to 1 or more in light and in dark.
- [x] The DueToday badge is measured through a fixture, because no live material showed it.

## Verify

Measure at 360 x 740, 390 x 844, and 430 x 932 CSS pixels with touch emulation. Block the service worker in the test context. Check the cards on `/`, `/materials/`, and one course page. Run `dotnet test tests/Ren.Courses.Tests/Ren.Courses.Tests.csproj`.

## Out of scope

The `animate-pulse` on the DueToday badge.

## Started

Not started.

## Outcome

DONE 2026-11-11. Branch `b-006-badge-contrast` (`c8d4921`, `25f419c`, `3922b62`) was squash merged as `b424163 fix: raise status badge contrast on material cards` and pushed in `34793bb..b424163`.

Fix: `Components/PostsList.razor:59` sets `text-red-700 dark:text-red-400`, `text-orange-800 dark:text-orange-400`, and `text-green-800 dark:text-green-400`. The 10 percent tint and 30 percent border stay.

Red then green, measured on `/` and `/materials/fixture-course-a` at 360, 390, and 430 px in both themes:

| Status | Red light | Red dark | Green light | Green dark |
|---|---:|---:|---:|---:|
| Expired | 3.12 | 4.20 | 5.24 | 5.55 |
| DueToday | 2.45 | 5.30 | 6.22 | 6.44 |
| Future | 1.92 | 6.63 | 6.12 | 8.31 |

Fixtures: `fixture-course-a-expired.md` and `fixture-course-a-due-today.md` supply the two missing states. Both declare `downloadLink`, so the build takes the external path and generates no PDF.

Review:

- Executor `exec-b006`, DeepSeek V4.1 Flash in `cmdc`, worktree `SCRATCH/wt-b006`.
- Reviewer Codex `gpt-6.1-sol` medium: **PASS**. It confirmed six files, colour meaning kept, no missed badge state, the fixtures exempt, and the theme path through the system preference. It confirmed the measurement composites the tint over the opaque card and excludes the pulse opacity, which the ticket excludes.
- Non-blocking report corrections: cite `red.txt` for the red rows, and say "navigation" not "reload".

Gates on the merged master `b424163`:

- Jest 12 suites, 223 tests, exit 0.
- .NET 271, 0 skipped, exit 0.
- Python 14, exit 0.
- Both fixture builds exit 0 with `0 unavailable`, on `127.0.0.1:56741` and `:56766`.
- Playwright **346 passed**, exit 0, which confirms the count.
- Workflow `42999703205` green. Both `build-metadata.txt` files read `2026-11-11T09:58:59Z`.

Limits:

- The contrast is measured at rest. The `animate-pulse` phase is out of scope, so the ratio during the animation is not proven.
- The computed colour was measured in Chromium and Firefox on this machine, not on a deployed phone.
- The spec reads `oklch()` and computes sRGB with channel clamping. It is not a pixel-level check.
- `TESTING.md` now records 346 tests and names B-006 among the merge measurements.
