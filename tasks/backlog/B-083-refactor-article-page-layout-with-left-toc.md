# B-083 — Refactor article page layout with left TOC sidebar and symmetrical wider reading column

**Status:** DONE
**Severity:** Should fix
**Source:** Owner request, 2026-12-14
**Depends on:** —

## Impact

Article pages currently place the Table of Contents on the right and constrain the reading column to `65ch`. Moving the TOC to a left sidebar and widening the centered reading column while keeping the right margin symmetrical with the left sidebar gives readers a larger, cleaner reading pane modeled after modern technical book layouts.

## Evidence

- `Components/Pages/Blog.razor:71-78` uses `xl:grid-cols-[1fr_minmax(auto,65ch)_1fr]` with an empty left spacer, `max-w-[65ch]` article column, and right-side `<aside>` TOC at lines 257-263.
- `Components/Pages/Blog.razor:80-219` centers the article header (`text-center`).
- `tests/fixtures/toc-fixtures.js:81-109` mirrors `Blog.razor` and is verified by `BlogPageTests.TocHarnessContract_MatchesTheArticleLayout` (`tests/Ren.Courses.Tests/BlogPageTests.cs:458-491`).
- `wwwroot/js/toc.js:67` scrolls `tocContainer.parentElement` to keep the active desktop TOC entry visible.

## Expected behavior

1. On desktop (`>= xl`), render a 3-column symmetrical grid in `Components/Pages/Blog.razor`:
   - Left column (`<aside class="hidden xl:block relative">`): sticky scrollable sidebar wrapping `#toc-content` (so `tocContainer.parentElement` stays the sticky scroll container), styled with a clean right border, a document/course title header, a `Table of Contents` section label, `#toc-content`, and a compact `Links` footer section (course page link when available + Home link).
   - Center column (`<article>`): wider reading column (`max-w-[78ch]`, grid track `minmax(0,78ch)`) giving significantly more reading space than `65ch`.
   - Right column (`<div class="hidden xl:block" aria-hidden="true"></div>`): empty spacer using the exact same track width (`minmax(240px,1fr)`) as the left sidebar so the right margin stays symmetrical with the left TOC column at every desktop viewport.
2. Left-align the article `<header>` (tags, title, subtitle, author/date metadata, and Download/Submit actions) for clean editorial reading flow, keeping `#submission-menu-panel` positioned cleanly within the viewport.
3. Improve `.prose` readability in `Styles/app.css` (comfortable reading line-height/size and crisp inline `code` pill styling without backtick pseudo-elements, preserving `pre code` styling and WCAG AA contrast across all 17 themes).
4. Keep mobile TOC (`<details>` + `#mobile-toc-content`) working and touch-accessible below `xl`, and keep `tests/fixtures/toc-fixtures.js` synchronized with `Blog.razor` so `TocHarnessContract_MatchesTheArticleLayout` passes.
5. Update `DESIGN.md` to document the new left-TOC, wider symmetrical article column layout.

## Acceptance criteria

- [x] Desktop article layout places `<aside>` TOC on the left, wider `<article>` (`max-w-[78ch]`) in the center, and a matching symmetrical right spacer column (`xl:grid-cols-[minmax(240px,1fr)_minmax(0,78ch)_minmax(240px,1fr)]`).
- [x] Left sidebar displays a clean title/header, `Table of Contents` heading, `#toc-content` inside its sticky scrollable parent, and a `Links` section.
- [x] Article header is left-aligned and maintains Download/Submit functionality and mobile touch targets (`>= 44px`).
- [x] `Styles/app.css` enhances `.prose` readability and inline code styling, and `wwwroot/css/app.css` is rebuilt cleanly.
- [x] `tests/fixtures/toc-fixtures.js` mirrors the updated `Blog.razor` hooks and `BlogPageTests.TocHarnessContract_MatchesTheArticleLayout` passes.
- [x] Unit tests in `tests/Ren.Courses.Tests/BlogPageTests.cs` verify the left-TOC grid ordering, wider reading column, and left-aligned header.
- [x] `npm test`, `dotnet test tests/Ren.Courses.Tests/Ren.Courses.Tests.csproj`, and headless Chromium layout verification (checking left/right symmetry, reading width, contrast, and zero horizontal overflow at `375px`, `768px`, and `1440px`) all pass.

## Verify

- `npm test`
- `dotnet test tests/Ren.Courses.Tests/Ren.Courses.Tests.csproj`
- Headless Chromium layout verification script in `.claygo/B-083/evidence/`

## Out of scope

- `Components/PostsList.razor` (tracked in `B-082`).
- Changes to non-article pages (`Courses.razor`, `Calendar.razor`, `FAQs.razor`, `Projects.razor`, `Bookings.razor`).

## Started

Base commit: `b9feee3`. Baseline: JS 406/406, .NET 517/523 (6 depot skipped), board 81 records valid.

## Outcome

Merged `ab4fd62` (`wt/B-083`). Refactored `Components/Pages/Blog.razor` to `xl:grid-cols-[minmax(240px,1fr)_minmax(0,78ch)_minmax(240px,1fr)]` with sticky left `<aside>` TOC, centered `max-w-[78ch]` `<article>`, `aria-hidden="true"` right spacer, and left-aligned `<header>` + `#submission-menu-panel`. Updated `Styles/app.css`, `tests/fixtures/toc-fixtures.js`, `DESIGN.md`, and `BlogPageTests.cs`. `.NET`: 519 passed, 0 failed, 6 skipped; `JS`: 406/406; Chromium: `0px` symmetry delta, zero horizontal overflow, WCAG AA across all 17 themes.
