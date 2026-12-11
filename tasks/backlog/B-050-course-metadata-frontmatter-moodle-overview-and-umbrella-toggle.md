# B-050 — Course metadata frontmatter, Moodle course overview UX, and umbrella course toggle

**Status:** DONE
**Severity:** Should fix
**Source:** The owner, 2026-12-11: course metadata frontmatter in `RensMaterialDepot/Courses/`, Moodle-style course overview UX, and umbrella course filter toggle without an `(All)` suffix.
**Depends on:** B-049

## Impact

Splitting lecture and laboratory into separate effective course keys (`cmsc-124-lec`, `cmsc-124-lab`, `cmsc-131-lab`) left course overview metadata (catalog description, units, prerequisites, schedules, venues) unmodeled and prevented students from toggling all components of a course together from a single umbrella chip or viewing a Moodle-style course overview header on course pages.

## Evidence

- `RensMaterialDepot` had no `Courses/` directory for course-level metadata frontmatter.
- `Components/CourseFilter.razor`, `Components/PostsList.razor`, `Components/Pages/Blog.razor`, and `Program.cs` emitted only effective component keys without umbrella base-course chips or routes.
- `Components/Pages/Materials.razor` and `Components/PostsList.razor` displayed course sections without course descriptions, prerequisites, credit counts, schedules, or venues.

## Expected behavior

- `RensMaterialDepot/Courses/cmsc-124.md` and `Courses/cmsc-131.md` store formal YAML frontmatter (`title`, `code`, `tags`, `credits`, `description`, `prerequisites`, `academicTerm`, `schedules`, `venues`).
- `Models/CourseMetadataFrontMatter.cs` and `Services/CourseMetadataProvider.cs` parse `Content/Courses/*.md` via `YamlDotNet`, return empty data safely when `Content/Courses/` is absent, and resolve exact component overrides with fallback to the bare base course key.
- `CourseFilter` renders clean uppercase umbrella chips (`CMSC 124`, `CMSC 131`, with no `(All)` suffix) alongside component chips (`CMSC 124 · LEC`, `CMSC 124 · LAB`, `CMSC 131 · LAB`). Selecting an umbrella chip displays all active components for that course.
- `Program.cs` (`AddEffectiveTagPages`) emits umbrella base-course routes (`/materials/cmsc-124`, `/materials/cmsc-131`) alongside component routes.
- `Materials.razor` renders a Moodle-style Course Overview header card (`data-course-overview`) with code, component, and credit badges, an inline component switcher (`All`, `Lecture`, `Laboratory`) when multiple components exist, title, description, prerequisite pills, and resolved schedule/venue details.
- `PostsList.razor` renders a compact Course Summary strip (`data-course-summary`) under each course section header when metadata exists and omits it gracefully when absent.

## Acceptance criteria

- [x] `Courses/cmsc-124.md` and `Courses/cmsc-131.md` added to `RensMaterialDepot` (`staging`) and validated with `python-frontmatter`.
- [x] `Models/CourseMetadataFrontMatter.cs` and `Services/CourseMetadataProvider.cs` implemented and registered as a singleton in `Program.cs`.
- [x] `CourseIdentity.GetFilterCourseKeys`, `CourseFilter.razor`, `Blog.razor`, `FAQs.razor`, `PostsList.razor`, `CatalogsList.razor`, `Materials.razor`, and `Program.cs` support umbrella course filtering and routing with clean uppercase chip labels and no `(All)` suffix.
- [x] `Materials.razor` renders `data-course-overview` and `PostsList.razor` renders `data-course-summary` using existing CSS tokens.
- [x] C# unit tests added in `tests/Ren.Courses.Tests/CourseMetadataProviderTests.cs` using synthetic temp fixtures only.
- [x] Jest tests added in `wwwroot/js/__tests__/course-filter.test.js` verifying umbrella filtering and absence of `(All)` labels.
- [x] Board validator, Python tests, conflict-marker guard, and Jest suites pass.

## Verify

Run `python3 -B tasks/validate_board.py`, `python3 -B -m unittest discover -s tasks -p "test_*.py"`, `python3 -B -m unittest discover -s .github/utils -p "test_*.py"`, `env -u BASH_ENV bash .github/utils/check_conflict_markers.sh`, and `npm test -- --no-coverage --ci`. Run `dotnet test` in a `.NET 9` environment to verify C# unit tests.

## Out of scope

- Authoring course metadata files for inactive historical courses.
- Modifying existing material filenames or `/articles/<slug>` routes.

## Started

Base commit: `43d1963` on `staging` (`Ren-s-Courses`), `dc86752` on `staging` (`RensMaterialDepot`).

## Outcome

- Added `Courses/cmsc-124.md` and `Courses/cmsc-131.md` to `RensMaterialDepot` (`staging`, commit `7936fd6`) and validated all 135 Markdown files with `python-frontmatter`.
- Added `Models/CourseMetadataFrontMatter.cs` (`CoursePrerequisite`, `CourseMetadataFrontMatter`), `CourseIdentity.GetFilterCourseKeys`, and `Services/CourseMetadataProvider.cs` (using `YamlDotNet`), registered as a singleton in `Program.cs` alongside umbrella route generation in `AddEffectiveTagPages`.
- Updated `CourseFilter.razor`, `Blog.razor`, `FAQs.razor`, `PostsList.razor`, `CatalogsList.razor`, and `Materials.razor` for umbrella course chips (clean uppercase course code without `(All)`), Moodle-style `data-course-overview` header cards with inline component switchers, and compact `data-course-summary` strips.
- Added synthetic C# unit tests in `tests/Ren.Courses.Tests/CourseMetadataProviderTests.cs` and Jest umbrella filter tests in `wwwroot/js/__tests__/course-filter.test.js`.
- Verified Jest (16 suites, 300 tests), Python utils tests (74 tests), board validation, and conflict-marker check all pass.
