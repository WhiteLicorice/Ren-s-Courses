# B-077 — Add Courses tab, dedicated course pages, and slim down Materials course overview

**Status:** DONE
**Severity:** Must fix
**Source:** Owner priority request on 2026-12-12
**Depends on:** B-050, B-052

## Impact

Students opening a course's Materials page (`/materials/{TagName}`) currently see the full course description, prerequisites, and material count stacked above the material list, pushing actual lecture and lab materials down the viewport—especially on mobile. Meanwhile, there is no top-level Courses tab where students can browse all courses and their descriptions or open a dedicated course overview page.

## Evidence

- `Components/Pages/Materials.razor:140-160` renders `_courseMetadata.Description` and `data-course-prerequisites` inside `<section data-course-overview>`.
- `Components/Pages/Materials.razor:195-197` renders `data-materials-count` (`X materials`) above `<PostsList>` on `/materials/{TagName}`.
- `menu.json:1-45` has 7 entries (`Home`, `Showcase`, `FAQs`, `Materials`, `Bookings`, `Calendar`, `Grades`) and no `Courses` tab.
- `Program.cs:459-529` generates `/materials/{tag}` static pages via `WebsiteKeys.AddEffectiveTagPages`, but no `/courses/{courseKey}` static pages exist.

## Expected behavior

1. `menu.json` includes a `Courses` tab (`link: "courses"`, `target: "_self"`) placed right before `Materials` so the top 3 desktop links (`Home`, `Showcase`, `FAQs`) remain unchanged, the desktop dropdown includes `Courses`, and the mobile drawer exposes `Courses` with `>= 44px` tap targets.
2. `/courses` (`Components/Pages/Courses.razor`) lists all courses with their code, title, description, optional credits/term/component badges, and a link to each dedicated course page (`/courses/{baseCourseKey}`), using a mobile-first layout (`grid-cols-1 md:grid-cols-2`) with desktop/mobile design parity and `DESIGN.md` tokens.
3. `/courses/{CourseKey}` (`Components/Pages/Courses.razor`) is the dedicated course page displaying the course description (`data-course-description`), prerequisites (`data-course-prerequisites`), number of visible materials (`data-course-materials-count`), credits, academic term, schedule, venue, and direct links to the course's materials (`/materials/{CourseKey}` and component views when applicable).
4. `/materials/{TagName}` (`Components/Pages/Materials.razor`) removes the course description, prerequisites (`data-course-prerequisites`), and material count (`data-materials-count`), keeping the compact operational header (code, component badge/switcher, credits, term, title, schedule/venue) and linking to the dedicated course page (`courses/{baseCourseKey}`).
5. `Program.cs` registers `/courses/{courseKey}` static pages in `WebsiteKeys.AddCoursePages` with the same slug and path-containment validation as `AddEffectiveTagPages`.
6. Synthetic fixture course metadata files exist under `tests/fixtures/site/Content/Courses/` (`fixture-course-a.md`, `fixture-course-b.md`) so bUnit and E2E fixture builds exercise real course descriptions and prerequisites without private depot content.

## Acceptance criteria

- [x] `menu.json` contains a `Courses` entry linking to `courses` right before `Materials`.
- [x] `Components/Pages/Courses.razor` renders `/courses` (all courses + descriptions) and `/courses/{CourseKey}` (description, prerequisites, material count, schedule/venue, materials link, and clean 404 fallback).
- [x] `Components/Pages/Materials.razor` no longer renders course description, `data-course-prerequisites`, or `data-materials-count` on `/materials/{TagName}`, and links to `courses/{baseCourseKey}`.
- [x] `Program.cs` generates `/courses/{courseKey}` pages via `WebsiteKeys.AddCoursePages` with route key validation.
- [x] Mobile-first UI/UX with desktop/mobile design parity, `>= 44px` mobile touch targets, WCAG AA contrast tokens, and zero `opacity-50`/`opacity-75` on `text-text-dim`.
- [x] `tests/fixtures/site/Content/Courses/fixture-course-a.md` and `fixture-course-b.md` exist with synthetic metadata.
- [x] Unit tests in `tests/Ren.Courses.Tests/` cover `/courses`, `/courses/{CourseKey}`, slimmed `/materials/{TagName}`, `<PageTitle>` values, and `AddCoursePages` route generation/validation.
- [x] `.NET`, `JS`, `Python`, `Task board`, and `Conflict markers` gates all pass.

## Verify

```bash
dotnet test tests/Ren.Courses.Tests/Ren.Courses.Tests.csproj
npm test
python3 -B -m unittest discover -s .github/utils -p "test_*.py"
python3 -B tasks/validate_board.py && python3 -B -m unittest discover -s tasks -p "test_*.py"
```

## Out of scope

- Playwright E2E spec updates and `PRODUCT.md`/`DESIGN.md`/`TESTING.md` doc updates (tracked in `B-078`).
- Any edits to `Content/` (private depot) or `.vendored/`/`.agents/`/`.claude/`.

## Started

Base commit `f505bbe` on `backlog`. Baseline: 488 .NET passed (6 skipped), 399 JS passed, 109 Python passed, 78 board records.

## Outcome

Merged `feat/b-077-courses-tab` (`a8b5294`, `0adcdef`) into `backlog` after independent review (`VERDICT: PASS` on round 2). Gates on `backlog`: 503 .NET passed (6 skipped), 399 JS passed, 109 Python passed, 78 board records valid, 0 conflict markers.
