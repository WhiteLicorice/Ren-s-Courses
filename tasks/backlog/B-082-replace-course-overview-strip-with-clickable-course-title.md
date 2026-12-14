# B-082 — Replace course overview strip with clickable course title link

**Status:** IN PROGRESS
**Severity:** Should fix
**Source:** Owner request, 2026-12-14
**Depends on:** B-079

## Impact

Each course accordion on the home page renders a separate `Course overview →` strip below the summary bar. Removing that strip and making the course title in the summary bar link directly to the course page reduces vertical clutter and keeps navigation obvious.

## Evidence

- `Components/PostsList.razor:47-58` renders `<div data-course-summary>` containing the `Course overview` link whenever `!GroupBySection && !string.IsNullOrWhiteSpace(sectionGroup.CourseHref)`.
- `Components/PostsList.razor:27-43` renders `@sectionGroup.Title` (or `@sectionGroup.Badge` when `Title` is empty) as plain text inside `<h2>`.
- `tests/Ren.Courses.Tests/BlogPageTests.cs:868-885` asserts the presence of `[data-course-summary]` and `Course overview`.

## Expected behavior

1. Remove the `<div data-course-summary>` strip and its `Course overview →` link from `Components/PostsList.razor`.
2. In the accordion `<summary>`, when `!GroupBySection && !string.IsNullOrWhiteSpace(sectionGroup.CourseHref)`:
   - When `sectionGroup.Title` is present, render `@sectionGroup.Title` inside `<h2>` as `<a href="@sectionGroup.CourseHref">` link with visible hover/focus feedback.
   - When `sectionGroup.Title` is empty, render `@sectionGroup.Badge` inside `<h2>` as `<a href="@sectionGroup.CourseHref">` link.
3. When `GroupBySection` is true or `sectionGroup.CourseHref` is empty (such as `General`), render plain heading text with no `<a>` link.
4. Keep the course badge (`@sectionGroup.Badge`) next to the clickable course title when `Title` is present, and keep the `<summary>` accordion toggle working when clicking outside the link.

## Acceptance criteria

- [ ] No `[data-course-summary]` element or `Course overview` text renders in `PostsList.razor`.
- [ ] Catalog course accordions on the home page render a clickable `<a href="courses/{baseKey}">` on the course title inside `<summary> h2`.
- [ ] Sections without a `CourseHref` (such as `General`) and `GroupBySection` sections render plain `<h2>` text without an `<a>` link.
- [ ] Unit tests in `tests/Ren.Courses.Tests/BlogPageTests.cs` verify the removed strip, the clickable course title link, and the non-linked fallback.
- [ ] `dotnet test tests/Ren.Courses.Tests/Ren.Courses.Tests.csproj` passes with zero failures.

## Verify

- `dotnet test tests/Ren.Courses.Tests/Ren.Courses.Tests.csproj`

## Out of scope

- `Components/Pages/Materials.razor` (its `data-course-overview` card is on dedicated course pages, not the home accordion).
- `Components/Pages/Blog.razor` article page layout (tracked in `B-083`).

## Started

Base commit: `b9feee3`. Baseline: JS 406/406, .NET 517/523 (6 depot skipped), board 81 records valid.

## Outcome

Pending.
