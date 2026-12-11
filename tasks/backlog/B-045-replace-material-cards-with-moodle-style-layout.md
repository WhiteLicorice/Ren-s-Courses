# B-045 — Replace material cards with Moodle-inspired traditional material layout

**Status:** BLOCKED
**Severity:** Should fix
**Source:** Owner UI/UX request on 2026-12-11 (awaiting mockup confirmation)
**Depends on:** —

## Impact

The current 2–3 column material card grid truncates descriptions (`line-clamp-2`), scatters chronological/course scanning across uneven rows, and feels less scannable than a traditional LMS course list.

## Evidence

- `Components/PostsList.razor:10-108` and `Components/PostGrid.razor`: renders materials in a multi-column card grid with `$ ./read.sh` footers.
- Owner requested a traditional Moodle-inspired material layout confirmed via mockup before implementation.

## Expected behavior

Materials render in collapsible Moodle-style course/topic sections with crisp horizontal activity rows, activity-type icons, clear titles/subtitles, inline status badges, published dates, and full mobile-desktop parity.

## Acceptance criteria

- Owner approves the interactive Moodle-style layout mockup.
- Refactor `PostsList.razor` (and `Blog.razor` / `Materials.razor` as needed) to render the approved Moodle-inspired layout.
- Preserve course filtering (`course-filter.js`), status badges (`FrontmatterStatusService`), WCAG AA contrast, `>= 44px` touch targets, and keyboard accessibility.
- Update bUnit, Jest, and Playwright tests.

## Verify

- `dotnet test`
- `npm test`
- `npm run test:e2e`

## Out of scope

Replacing `ProjectsList.razor` (Showcase) or `Bookings.razor` unless requested by the owner.

## Started

—

## Outcome

—
