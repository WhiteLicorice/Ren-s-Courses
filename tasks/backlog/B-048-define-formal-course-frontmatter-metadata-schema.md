# B-048 — Define formal CourseFrontMatter metadata schema

**Status:** DONE
**Severity:** Should fix
**Source:** Owner architectural decision on 2026-12-11 (mandated by Moodle-style materials layout growth)
**Depends on:** —

## Impact

`Models/CourseFrontMatter.cs` is currently an empty subclass of `MarkdownFrontMatter` with no formal properties for material type, module/week grouping, course display metadata, or PDF availability. As course metadata grows for the Moodle-inspired material layout (`B-045`) and multi-course filtering, relying on ad-hoc frontmatter conventions or brittle string heuristics makes rendering, validation, and fixture testing fragile.

## Evidence

- `Models/CourseFrontMatter.cs:1-8`: empty class inheriting `MarkdownFrontMatter`.
- Owner requested a formal Course frontmatter model to support growing course material metadata (while keeping backward compatibility with existing Markdown files that omit optional fields).

## Expected behavior

`CourseFrontMatter` formally defines typed, backward-compatible metadata fields (with safe defaults when omitted in existing Markdown files):

- `MaterialType` (e.g. `Lecture`, `Lab`, `Machine Problem`, `Exam`, `Slides`, `Reading`, `Announcement`, defaulting to `Material` / inferred cleanly when unset)
- `CourseTitle` (optional human-readable course title, e.g. `"Design and Implementation of Programming Languages"`)
- `Module` / `Topic` / `Week` (optional section grouping label, e.g. `"Week 9"` or `"Syntax Analysis"`)
- `Order` (optional integer sort tie-breaker within a section)
- `PdfUrl` / `HasPdf` (optional explicit PDF path or toggle, falling back to convention)
- Helper methods on `CourseFrontMatter` (e.g., normalized `GetMaterialKind()`, `GetSectionLabel()`, `GetPrimaryCourse()`) so Razor views and tests never duplicate parsing logic.

## Acceptance criteria

- Extend `Models/CourseFrontMatter.cs` with formal, well-documented properties and normalized helper methods while keeping 100% backward compatibility with existing frontmatter that omits the new fields.
- Update fixture builders (`tests/Ren.Courses.Tests/EphemeralPost.cs` and fixture content under `tests/fixtures/site/Content`), never real course materials, to exercise both minimal legacy frontmatter and full formal `CourseFrontMatter`.
- Add comprehensive bUnit/xUnit tests in `tests/Ren.Courses.Tests/CourseFrontMatterTests.cs` covering defaults, case-insensitive normalization, ordering, and section/type helpers.
- Document the formal frontmatter fields concisely in `README.md` or `PRODUCT.md`.

## Verify

- `dotnet test`

## Out of scope

Migrating private real course materials in `RensMaterialDepot`.

## Started

Not recorded.

## Outcome

Merged `task/B-048` onto `staging` (`f7a85e9`): defined formal backward-compatible `CourseFrontMatter` metadata schema and normalized helpers with synthetic xUnit fixture tests.
