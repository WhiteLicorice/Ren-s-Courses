# B-067 — Wave 7 C# launchSettings nesting and legacy test namespace nits

**Status:** DONE
**Severity:** Nice to have
**Source:** Wave 7 Ponytail audit on 2026-12-11.
**Depends on:** —

## Impact

Two minor project-configuration and test-organization nits were found during the Wave 7 Lane 1 audit. Neither affects production builds or test execution results.

## Evidence

- `Properties/launchSettings.json:37-47`: The `"IIS Express"` profile is nested inside `"profiles.https"` instead of being a direct child of `"profiles"`.
- `tests/Ren.Courses.Tests/CalendarEventProviderTests.cs:1` and `tests/Ren.Courses.Tests/CalendarViewModelTests.cs:8`: Both files still declare `namespace BlazorStaticMinimalBlog.Tests;` while every other file in `tests/Ren.Courses.Tests/` uses `namespace Ren.Courses.Tests;`.

## Why this does not block the current wave

All .NET Release tests pass (`481` passed, `6` skipped without depot, `0` failed) and CI does not invoke the IIS Express launch profile.

## Expected behavior

- Move `"IIS Express"` up one level under `"profiles"` in `Properties/launchSettings.json`.
- Align `CalendarEventProviderTests.cs` and `CalendarViewModelTests.cs` to `namespace Ren.Courses.Tests;`.

## Promotion condition

Promote during the next maintenance pass on `Properties/launchSettings.json` or `tests/Ren.Courses.Tests/`.

## Acceptance criteria

- `dotnet test tests/Ren.Courses.Tests/Ren.Courses.Tests.csproj -c Release` passes with 0 failures.
- `Properties/launchSettings.json` validates with `"IIS Express"` as a direct child of `"profiles"`.

## Outcome

Resolved and verified on the `backlog` branch on 2026-12-11.
