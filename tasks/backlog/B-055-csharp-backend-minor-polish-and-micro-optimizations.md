# B-055 — C# backend minor polish and micro-optimizations

**Status:** DONE
**Severity:** Nice to have
**Source:** Wave 5 Ponytail C# backend audit on 2026-12-11.
**Depends on:** —

## Impact

Minor redundant I/O, repeated allocations, uncompiled regexes, and unused JSON properties remain in backend helpers. None of these cause defects or test failures, so they are deferred to the backlog.

## Evidence

- `Services/OfflineBundleGenerator.cs:93,369`: Reads `workerTemplatePath` twice (once with `File.ReadAllText`, once with `HashFile`).
- `Services/HolidaysProvider.cs:55-56`: Instantiates `JsonSerializerOptions` inside the `foreach (var year in years)` loop.
- `Services/SlugHelper.cs:10-12`: Uses uncompiled `Regex.Replace` and does not collapse consecutive hyphens (`"foo - bar"` becomes `"foo---bar"`).
- `Services/CourseContentProvider.cs:30-31` and `Services/FAQContentProvider.cs:30-31`: Recompute `TimeZoneInfo.ConvertTimeFromUtc` instead of using `BuildTimeProvider.LocalTermStart` and `BuildTimeProvider.LocalTermEnd`.
- `Services/MenuConfigService.cs:18,28`: Deserializes `MenuItemJson.Icon` and always discards it.
- `Services/BuildTimeProvider.cs:130`: Orders `ActiveCourses` in startup logs without `StringComparer.OrdinalIgnoreCase`.

## Expected behavior

- Read `workerTemplatePath` bytes once and reuse them for hashing and UTF-8 decoding.
- Hoist `JsonSerializerOptions` in `HolidaysProvider` to a `static readonly` field.
- Use `[GeneratedRegex]` in `SlugHelper.Slugify` and collapse repeated hyphens.
- Reuse `BuildTimeProvider.LocalTermStart` and `BuildTimeProvider.LocalTermEnd` in content providers.
- Either map `MenuItemJson.Icon` or remove the unused property.
- Pass `StringComparer.OrdinalIgnoreCase` when sorting `ActiveCourses` for logging.

## Acceptance criteria

- All six cleanup items are implemented with no behavior regressions.
- `dotnet test tests/Ren.Courses.Tests/Ren.Courses.Tests.csproj -c Release` passes with 0 failures.

## Outcome

Resolved and verified on the `backlog` branch on 2026-12-11.
