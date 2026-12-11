# B-068 — Wave 7 Null.razor profanity comment nit

**Status:** DONE
**Severity:** Nice to have
**Source:** Wave 7 Ponytail audit on 2026-12-11.
**Depends on:** —

## Impact

A single internal C# comment in `Components/Null.razor` uses informal profanity in a public academic course repository. It has no runtime or rendered HTML effect.

## Evidence

- `Components/Null.razor:21`: Contains an informal profane comment line in a public repository.

## Why this does not block the current wave

This comment is stripped at compile time and does not affect rendering, accessibility, or tests.

## Expected behavior

- Remove line 21 in `Components/Null.razor` or replace it with a plain technical note.

## Promotion condition

Promote during the next cleanup pass on `Components/`.

## Acceptance criteria

- `Components/Null.razor` contains no informal profanity.
- `dotnet test tests/Ren.Courses.Tests/Ren.Courses.Tests.csproj -c Release` passes with 0 failures.

## Outcome

Resolved and verified on the `backlog` branch on 2026-12-11.
