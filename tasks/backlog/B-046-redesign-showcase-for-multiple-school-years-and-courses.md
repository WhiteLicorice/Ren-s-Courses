# B-046 — Redesign Showcase for multiple School Years with overlapping courses

**Status:** DONE
**Severity:** Should fix
**Source:** Owner UI/UX request on 2026-12-11 (mockup approved)
**Depends on:** —

## Impact

The current Showcase (`/projects` tag cloud + `/projects/{TagName}` flat list) forces visitors to pick a single course tag first and mixes all School Years together with only a `10px` year badge. When the same course runs across multiple School Years, students and visitors cannot filter by School Year, compare cohorts across years, or filter School Year and Course together, especially on phones.

## Evidence

- `Components/Pages/Projects.razor:10-90`: splits `/projects` into a tag-only catalog and a single-tag flat alphabetical list without School Year grouping or combined filtering.
- `Components/ProjectsList.razor:14-138`: nests `<a>` inside `<summary>`, hides `Documentation`/`Repository` text on mobile (`hidden sm:inline`), uses `10px` year labels, and applies `text-justify` to abstracts.
- `Models/ProjectFrontMatter.cs:15-28`: already carries `SchoolYear` (`GetSchoolYear()` → `YYYY-(YYYY+1)`) and `Tags`.

## Expected behavior

A mobile-first Showcase interface lets visitors browse all projects directly on `/projects` (while preserving `/projects/{TagName}` deep links) using a combined **School Year × Course** filter bar, with dynamic per-filter counts and collapsible School Year sections (newest A.Y. first) so overlapping courses across multiple years stay clear and scannable on both phones and desktops.

## Acceptance criteria

- Owner approves the interactive Showcase mockup.
- Implement mobile-first two-axis filtering (School Year + Course, with live count updates and empty-state handling) using static HTML + vanilla JS (no Blazor runtime).
- Group projects cleanly by School Year (newest first) with clear course badges, `>= 44px` touch targets on phones, always-visible labeled `Documentation` and `Repository` links, left-aligned abstracts, and zero interactive `<a>` elements nested inside `<summary>`.
- Preserve `/projects/{TagName}` routes (pre-selecting that course filter) and update bUnit, Jest, and Playwright tests.

## Verify

- `dotnet test`
- `npm test`
- `npm run test:e2e`

## Out of scope

Changing `ProjectFrontMatter` YAML schema on existing student project markdown files.

## Started

Not recorded.

## Outcome

Merged `task/B-046` onto `staging` (`3d7d721`): redesigned Showcase for multiple School Years and overlapping courses with mobile-first two-axis multi-select filtering. 11 new Jest tests + updated bUnit/Playwright fixture tests.
