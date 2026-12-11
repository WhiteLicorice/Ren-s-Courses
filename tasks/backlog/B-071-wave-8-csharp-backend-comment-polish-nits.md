# B-071 — Wave 8 C# backend comment polish nits

**Status:** DONE
**Severity:** Nice to have
**Source:** Wave 8 Ponytail C# backend audit on 2026-12-11.
**Depends on:** —

## Impact

Two C# comments contain a verbatim duplicate or an outdated launchSettings date format example. Neither affects runtime behavior or tests.

## Evidence

- `Program.cs:430-431` and `Program.cs:438-439`: The comment explaining why `RemovePostPages` removes individual post pages post-parse is duplicated verbatim above and inside the method.
- `Services/BuildTimeProvider.cs:113-114`: The comment states that `launchSettings uses ISO with Z`, whereas `Properties/launchSettings.json` now uses plain `YYYY-MM-DD` dates (`"2026-08-01"`, `"2026-12-31"`).

## Why this does not block the current wave

All .NET Release tests pass (`481` passed, `6` skipped, `0` failed).

## Expected behavior

- Remove the inner duplicate comment in `Program.cs:438-439`.
- Update the parenthetical example in `Services/BuildTimeProvider.cs:113-114` to match `Properties/launchSettings.json`.

## Promotion condition

Promote during the next maintenance pass on `Program.cs` or `Services/BuildTimeProvider.cs`.

## Acceptance criteria

- `dotnet test tests/Ren.Courses.Tests/Ren.Courses.Tests.csproj -c Release` passes with 0 failures.

## Outcome

Resolved and verified on the `backlog` branch on 2026-12-11.
