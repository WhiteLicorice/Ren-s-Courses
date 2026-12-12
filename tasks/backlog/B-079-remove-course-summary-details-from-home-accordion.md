# B-079 — Remove course description, prerequisites, and item count from landing home page accordions

**Status:** TODO
**Severity:** Must fix
**Source:** Owner spot-check screenshot on 2026-12-12
**Depends on:** B-077

## Impact

Although `B-077` moved course description, prerequisites, and material count off `/materials/{TagName}` and onto dedicated `/courses/{CourseKey}` pages, the landing home page (`/` via `Components/PostsList.razor`) still renders all three elements inside every course accordion: the `N items` count badge (`[data-course-section-count]`), the course description paragraph, and the `PREREQUISITE:` chips. Those details belong on each dedicated course page, not cluttering the landing page materials list.

## Evidence

- `Components/PostsList.razor:45-47` renders `<span ... data-course-section-count>@FormatItemCount(sectionGroup.Items.Count)</span>` (`7 items`) in the accordion `<summary>` header.
- `Components/PostsList.razor:54-59` renders `@sectionGroup.Metadata.Description` inside `[data-course-summary]`.
- `Components/PostsList.razor:61-72` renders the `Prerequisite:` / `Prerequisites:` chips inside `[data-course-summary]`.
- `Components/PostsList.razor:73-81` renders the `Course overview ->` link.

## Expected behavior

1. Remove the `[data-course-section-count]` (`N items`) badge from `Components/PostsList.razor` accordion headers (and remove dead `FormatItemCount` if unused).
2. Remove the course description paragraph and prerequisite chips from `[data-course-summary]` in `Components/PostsList.razor`.
3. Keep the `Course overview ->` link cleanly accessible on both mobile (`>= 44px` tap target) and desktop, linking to the dedicated course page (`/courses/{baseKey}`) where description, prerequisites, and material count live, without leaving an empty strip when no link is present.
4. Ensure any client JS (e.g., `wwwroot/js/course-filter.js`) that previously updated `[data-course-section-count]` handles its absence cleanly with zero console errors, and update unit/JS/E2E tests and docs (`TESTING.md`) as needed.
5. Maintain mobile-first UI/UX, WCAG accessibility, and desktop/mobile parity (applying vendored `impeccable`, `humanizer`, and `ponytail-review` skills).

## Acceptance criteria

- [ ] Landing home page (`/`) course accordions omit the `N items` count badge, course description, and prerequisite chips.
- [ ] The `Course overview ->` link remains cleanly positioned with `>= 44px` mobile tap target and points to `/courses/{baseKey}`.
- [ ] `wwwroot/js/course-filter.js` and Jest tests pass with no errors when `[data-course-section-count]` is absent.
- [ ] `.NET` build has 0 warnings and 0 errors, and all `.NET`, `JS`, and relevant Playwright E2E tests pass.
- [ ] `TESTING.md` reflects exact live test counts.

## Verify

```bash
dotnet build tests/Ren.Courses.Tests/Ren.Courses.Tests.csproj --no-incremental
dotnet test tests/Ren.Courses.Tests/Ren.Courses.Tests.csproj --no-build
npm test
python3 -B tasks/validate_board.py && python3 -B -m unittest discover -s tasks -p "test_*.py"
```

## Out of scope

- Restoring the landing page `"Ren's Courses is a headless..."` lead blurb (tracked in `B-080`).

## Started

_Not started._

## Outcome

_Pending._
