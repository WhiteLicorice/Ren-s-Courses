# B-061 — Wave 6 C# backend project and whitespace-tag polish nits

**Status:** DONE
**Severity:** Nice to have
**Source:** Wave 6 Ponytail C# backend audit on 2026-12-11.
**Depends on:** —

## Impact

A dead `<InternalsVisibleTo>` property inside `<PropertyGroup>` duplicates `Properties/AssemblyInfo.cs`, and four content providers check `Tags.Any()` instead of filtering out blank strings. Neither causes current defects.

## Evidence

- `BlazorStaticMinimalBlog.csproj:7` and `Properties/AssemblyInfo.cs:3`: `<InternalsVisibleTo>Ren.Courses.Tests</InternalsVisibleTo>` in `<PropertyGroup>` is a no-op because `AssemblyInfo.cs` declares `[assembly: InternalsVisibleTo("Ren.Courses.Tests")]`.
- `Services/BookingContentProvider.cs:28`, `Services/CalendarEventProvider.cs:53`, `Services/CourseContentProvider.cs:57`, `Services/FAQContentProvider.cs:55`: Check `!(Tags?.Any() ?? false)` instead of ignoring whitespace-only tag entries.

## Expected behavior

- Remove the dead `<InternalsVisibleTo>` property from `BlazorStaticMinimalBlog.csproj` (or move it into an `<ItemGroup>` and delete `Properties/AssemblyInfo.cs`).
- Check `!(Tags?.Any(t => !string.IsNullOrWhiteSpace(t)) ?? false)` across all four content providers.

## Acceptance criteria

- Both cleanup items are implemented with regression tests for whitespace-only tag lists.
- `dotnet test tests/Ren.Courses.Tests/Ren.Courses.Tests.csproj -c Release` passes with 0 failures.

## Outcome

Resolved and verified on the `backlog` branch on 2026-12-11.
