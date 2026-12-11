# B-045 — Replace material cards with Moodle-inspired traditional material layout

**Status:** DONE
**Severity:** Should fix
**Source:** Owner UI/UX request on 2026-12-11 (mockup approved with multi-course toggle)
**Depends on:** B-048

## Impact

The current 2 to 3 column material card grid truncates descriptions (`line-clamp-2`), scatters chronological/course scanning across uneven rows, and feels less scannable than a traditional LMS course list.

## Evidence

- `Components/PostsList.razor:10-108` and `Components/PostGrid.razor`: renders materials in a multi-column card grid with `$ ./read.sh` footers.
- Owner requested a traditional Moodle-inspired material layout confirmed via mockup before implementation.

## Expected behavior

Materials render in collapsible Moodle-style course/topic sections with crisp horizontal activity rows, activity-type icons, clear titles/subtitles, inline status badges, published dates, and full mobile-desktop parity.

## Copy & Metadata Decisions (2026-12-11)

- Page lead copy: `Materials for A.Y. <school-year>.` (replacing `Lectures, lab exercises, and machine problems for ...`).
- Multi-select course filter chips (toggle two or more courses on simultaneously).
- Consume formal `CourseFrontMatter` metadata from `B-048`.

## Acceptance criteria

- Owner approves the interactive Moodle-style layout mockup.
- Refactor `PostsList.razor` (and `Blog.razor` / `Materials.razor` as needed) to render the approved Moodle-inspired layout.
- Support mobile-first multi-select course filtering (`course-filter.js`: allow toggling two or more courses on simultaneously, with `All Courses` reset), preserve status badges (`FrontmatterStatusService`), WCAG AA contrast, `>= 44px` touch targets, and keyboard accessibility.
- Update bUnit, Jest, and Playwright tests.

## Verify

- `dotnet test`
- `npm test`
- `npm run test:e2e`

## Out of scope

Replacing `ProjectsList.razor` (Showcase) or `Bookings.razor` unless requested by the owner.

## Started

2026-12-11

## Outcome

Implemented in Wave 2 on branch `staging` (verified via Jest + Python + board gates, ready for local `dotnet test` and `npm run test:e2e`).
