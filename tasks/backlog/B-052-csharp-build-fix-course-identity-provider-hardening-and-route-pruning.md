# B-052 — C# build fix, course identity and provider hardening, and route pruning

**Status:** DONE
**Severity:** Must fix
**Source:** Post-B-051 audit on 2026-12-11: resolve the .NET 9 Razor compile error in `Materials.razor`, prevent inactive schedule/venue leaks and inactive material route generation, isolate `SiteLayout.CoursesDirectory`, and harden YAML null collections and course identity fallbacks.
**Depends on:** B-050

## Impact

A nested `@{` block inside an `@if` statement in `Components/Pages/Materials.razor` broke .NET 9 Razor compilation. In addition, umbrella routes could leak inactive component schedules or venues, inactive/draft/future `materials/<tag>` routes remained in `PagesToGenerate`, `SITE_PROFILE=e2e-relative` could read repo-root `Content/Courses/`, null YAML lists could throw `NullReferenceException`, and unrestricted prefix fallback could match unrelated courses such as `cmsc-197` against `cmsc-197-gdd`.

## Evidence

- `Components/Pages/Materials.razor:35` opened a nested `@{` block inside an `@if` block.
- `Models/CourseMetadataFrontMatter.cs` fell back to unrelated schedule/venue entries when a requested component had no entry, and lacked an active-component filter for umbrella routes.
- `Program.cs` (`AddEffectiveTagPages`) appended visible tag keys without pruning inactive/draft/future `materials/<tag>` routes, and registered `CourseMetadataProvider` against repo-root `Content/Courses/` rather than `siteLayout.CoursesDirectory`.
- `Models/CourseIdentity.cs` (`BuildCourseKey`) could double-suffix a base course tag that already ended with `-{slug}`.
- `Services/CourseMetadataProvider.cs` allowed unrestricted prefix fallback and swallowed YAML parse errors in an empty `catch { }`.

## Expected behavior

- `Components/Pages/Materials.razor` compiles cleanly under .NET 9 Razor without nested `@{` blocks inside `@if`/`else`.
- `CourseMetadataFrontMatter.ResolveComponentEntry` returns `null` when a specific non-blank component has no match, and `ResolveSchedule`/`ResolveVenue` overloads filter umbrella entries strictly to active components.
- `AddEffectiveTagPages` prunes inactive, draft, and future `materials/` routes before adding visible keys, and `SiteLayout.CoursesDirectory` isolates `e2e-relative` course metadata.
- Null YAML `Tags`, `Prerequisites`, and `Authors` collections deserialize safely across all providers, models, and Razor views.
- `CourseIdentity.BuildCourseKey` avoids double-suffixing, `CourseMetadataProvider.GetMetadata` restricts prefix fallback to recognized component suffixes, and malformed YAML parse errors log to `Console.Error`.

## Acceptance criteria

- [x] Nested `@{` removed from `Components/Pages/Materials.razor` and active component labels wired to `ResolveSchedule` and `ResolveVenue`.
- [x] `CourseMetadataFrontMatter` returns `null` for missing components, supports `IEnumerable<string>? activeComponents` umbrella filtering, and coalesces null YAML collections.
- [x] `Program.cs` prunes non-visible `materials/` routes in `AddEffectiveTagPages`, adds `SiteLayout.CoursesDirectory`, wires `CourseMetadataProvider`, and removes unused `WebsiteKeys.Courses`.
- [x] Null `Tags`, `Prerequisites`, and `Authors` guarded across `CourseContentProvider`, `BookingContentProvider`, `FAQContentProvider`, `CalendarEventProvider`, `ProjectFrontMatter`, `CourseMetadataFrontMatter`, `Materials.razor`, `PostsList.razor`, and `Blog.razor`.
- [x] `CourseIdentity.BuildCourseKey` prevents double-suffixing, and `CourseMetadataProvider` restricts prefix fallback to recognized component suffixes while logging malformed YAML to `Console.Error`.
- [x] Synthetic xUnit tests added in `CourseMetadataProviderTests.cs`, `CourseFrontMatterTests.cs`, and `WebsiteKeysTests.cs`.

## Verify

Run `dotnet test tests/Ren.Courses.Tests/Ren.Courses.Tests.csproj` (via CI when `.NET 9 SDK` is absent locally), plus `python3 -B tasks/validate_board.py` and `env -u BASH_ENV bash .github/utils/check_conflict_markers.sh`.

## Out of scope

- Modifying any files in `RensMaterialDepot` or `Content/`.

## Started

Base commit: `b7f9863` on `staging` (`Ren-s-Courses`).

## Outcome

- Fixed the Razor compile error in `Components/Pages/Materials.razor` and wired component-scoped and active-component umbrella schedule/venue resolution.
- Hardened `CourseMetadataFrontMatter`, `CourseIdentity`, `CourseMetadataProvider`, `Program.cs`, and all content providers/models against null YAML collections, inactive route leaks, `e2e-relative` path leakage, double-suffix keys, and overly broad prefix matching.
- Added xUnit regression tests in `tests/Ren.Courses.Tests/CourseMetadataProviderTests.cs`, `CourseFrontMatterTests.cs`, and `WebsiteKeysTests.cs` (executed in GitHub Actions `.NET` gate on push).
