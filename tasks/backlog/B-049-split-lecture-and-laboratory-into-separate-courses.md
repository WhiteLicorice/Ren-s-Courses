# B-049 — Split lecture and laboratory into separate courses

**Status:** DONE
**Severity:** Should fix
**Source:** The owner, 2026-12-11: "Additionally, the laboratory and lecture of each course is a separate course from each other (do this refactor). For example, cmsc-124-lab is different from cmsc-124-lec. Fold this in as a ticket, updating materials depot as well."
**Depends on:** —

## Impact

Lecture and laboratory sections of the same catalog course (for example, `CMSC 124` Lecture vs. Laboratory, or `CMSC 131` Laboratory when only the lab section is taught) previously shared a single tag (`cmsc-124`, `cmsc-125`, `cmsc-131`). Activating `cmsc-131` exposed both lecture and lab materials, bookings, FAQs, and RSS feeds under one combined tag instead of letting lecture and laboratory be toggled, filtered, and subscribed independently.

## Evidence

- `Ren-s-Grades-Viewer/objects/CourseDirectory.ts` tracks lecture and laboratory offerings independently per academic year (for A.Y. 2026-2027: `CMSC 124` Lecture + Laboratory and `CMSC 131 Laboratory` only).
- `.github/workflows/build-and-publish.yml:34` previously set `ACTIVE_COURSES: "cmsc-124,cmsc-131"`.
- `WhiteLicorice/RensMaterialDepot` carries 96 files tagged with `cmsc-124`, `cmsc-125`, or `cmsc-131` across `Bookings/`, `Events/`, `FAQs/`, `Materials/`, and `Projects/`.

## Expected behavior

- Course-tagged frontmatter keeps clean catalog tags (`tags: [cmsc-124]`, `tags: [cmsc-125]`, `tags: [cmsc-131]`, `tags: [cmsc-197-gdd]`) and introduces a formal optional `type` frontmatter field (`type: Lecture`, `type: Laboratory`, or any custom type, defaulting to `null` when omitted).
- Shared identity logic (`Models/CourseIdentity.cs` in C# and `normalize_course_type_slug` / `effective_course_keys` in `.github/utils/generate_feed.py`) maps `Lecture`/`lec` to `lec`, `Laboratory`/`lab` to `lab`, and any other string to a lowercase hyphenated slug, producing effective course keys such as `cmsc-124-lec`, `cmsc-124-lab`, `cmsc-131-lab`, or `cmsc-124-recitation`. Omitted `type` keeps the bare tag (such as `cmsc-197-gdd`).
- `BuildTimeProvider.IsCourseActive(tags, courseType)` and `generate_feed.py` match either the effective course key or the bare base tag against `ACTIVE_COURSES`, so `ACTIVE_COURSES="cmsc-124-lec,cmsc-124-lab,cmsc-131-lab"` activates CMSC 124 Lecture/Lab and CMSC 131 Lab while hiding CMSC 131 Lecture, and a bare `cmsc-124` matches all types under `cmsc-124`.
- All providers (`CourseContentProvider`, `BookingContentProvider`, `FAQContentProvider`, `CalendarEventProvider`), Razor UI surfaces (`Blog.razor`, `PostsList.razor`, `Materials.razor`, `FAQs.razor`, `Projects.razor`, `ProjectsList.razor`, `CatalogsList.razor`, `Bookings.razor`), static tag page generation (`Program.cs`), and per-course RSS feeds (`feed-<effective-key>.xml`) use effective course keys consistently.
- Existing material filenames and article slugs stay unchanged so published `/articles/<slug>` URLs and PDF filenames do not break.

## Acceptance criteria

- [x] `Models/CourseIdentity.cs` implements `NormalizeTypeSlug`, `BuildCourseKey`, and `GetEffectiveCourseKeys`, and all five course-tagged frontmatter models (`CourseFrontMatter`, `BookingFrontmatter`, `CalendarEventFrontmatter`, `FAQFrontmatter`, `ProjectFrontMatter`) expose `public string? Type { get; set; }`.
- [x] `BuildTimeProvider.IsCourseActive(tags, courseType)`, all four content providers, and all Razor filter/chip/grouping surfaces use effective course keys while keeping bare-tag matching backward compatible.
- [x] `.github/utils/generate_feed.py` mirrors `CourseIdentity` and emits per-course RSS feeds by effective key, with unit tests in `.github/utils/test_generate_feed.py`.
- [x] C# unit tests in `tests/Ren.Courses.Tests/CourseFrontMatterTests.cs` cover `Type` defaults, standard and arbitrary type slugs, `GetBaseCourse()`, `GetPrimaryCourse()`, and `BuildTimeProvider.IsCourseActive(tags, type)`.
- [x] All 96 `cmsc-124`, `cmsc-125`, and `cmsc-131` files in `RensMaterialDepot` keep clean catalog tags and declare `type: Lecture` or `type: Laboratory` (leaving 36 `cmsc-197-gdd` files and `Events/iiars-conference.md` untouched).
- [x] `.github/workflows/build-and-publish.yml` sets `ACTIVE_COURSES: "cmsc-124-lec,cmsc-124-lab,cmsc-131-lab"`, and `PLAYBOOK.md` documents the formal `type` field and `CourseIdentity` contract.
- [x] Board validator, Python tests, feed dry-run against `RensMaterialDepot/Materials`, conflict-marker guard, and Jest suites pass.

## Verify

Run `tasks/validate_board.py`, `tasks` unit tests, `.github/utils` unittest, `check_conflict_markers.sh`, `npm test -- --no-coverage --ci`, and a `generate_feed.py` dry-run against `RensMaterialDepot/Materials` with `ACTIVE_COURSES="cmsc-124-lec,cmsc-124-lab,cmsc-131-lab"`. Run `dotnet test` locally in a `.NET 9` environment to verify the new C# unit tests.

## Out of scope

- Renaming existing material filenames or `/articles/<slug>` URLs.
- Splitting single-component electives (`cmsc-197-gdd`).

## Started

Base commit: `e31d16f` on `staging` (`Ren-s-Courses`), `a6c8c96` on `master` (`RensMaterialDepot`).

## Outcome

- Implemented `Models/CourseIdentity.cs` and `ICourseTypedFrontMatter`, added optional `Type` to all five course-tagged frontmatter models (`CourseFrontMatter`, `BookingFrontmatter`, `CalendarEventFrontmatter`, `FAQFrontmatter`, `ProjectFrontMatter`), added `GetBaseCourse()` and `GetCourseKeys()`, and updated `GetPrimaryCourse()` to return effective course keys.
- Updated `BuildTimeProvider.IsCourseActive`, `CourseContentProvider`, `BookingContentProvider`, `FAQContentProvider`, `CalendarEventProvider`, `Program.cs` (`AddEffectiveTagPages`), and Razor components (`Blog.razor`, `PostsList.razor`, `Materials.razor`, `FAQs.razor`, `Projects.razor`, `ProjectsList.razor`, `CatalogsList.razor`, `Bookings.razor`) to bind effective course keys consistently.
- Updated `.github/utils/generate_feed.py` with `normalize_course_type_slug` and `effective_course_keys`, added Python unit tests in `.github/utils/test_generate_feed.py`, and added C# unit tests in `tests/Ren.Courses.Tests/CourseFrontMatterTests.cs`.
- Reset `WhiteLicorice/RensMaterialDepot` `staging` to `origin/master` (`a6c8c96`) and added `type: Lecture` (26 files) or `type: Laboratory` (70 files) across 96 files while keeping clean catalog tags intact (`dc86752`, `96 files changed, 96 insertions(+)`). Left 36 `cmsc-197-gdd` files and `Events/iiars-conference.md` untouched and verified all 133 Markdown files parse cleanly with `python-frontmatter`.
- Updated `PLAYBOOK.md` `Static Generation` notes for the formal `type:` field and `CourseIdentity` contract.
- Verified feed dry-run against `RensMaterialDepot/Materials` (`ACTIVE_COURSES="cmsc-124-lec,cmsc-124-lab,cmsc-131-lab"`): generated `feed-cmsc-124-lec.xml`, `feed-cmsc-124-lab.xml`, and `feed-cmsc-131-lab.xml`, and excluded `cmsc-131-lec`.
