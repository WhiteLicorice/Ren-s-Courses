# B-072 — Wave 8 Svg.razor stale FIXME comment nit

**Status:** DONE
**Severity:** Nice to have
**Source:** Wave 8 Ponytail UI and accessibility audit on 2026-12-11.
**Depends on:** —

## Impact

`Components/Svg.razor:11` retains a stale `FIXME` comment about the GitHub icon in light themes even though `fill-current` already inherits theme tokens cleanly across all 17 themes.

## Evidence

- `Components/Svg.razor:11`: Contains `@*FIXME: The GitHub icon in light themes is so cursed.*@` while line 4 already applies `fill-current` on `<svg>`.

## Why this does not block the current wave

Razor comments are stripped at compile time and all 17 themes pass WCAG AA contrast checks.

## Expected behavior

- Remove the stale `FIXME` comment at `Components/Svg.razor:11`.

## Promotion condition

Promote during the next cleanup pass on `Components/`.

## Acceptance criteria

- `dotnet test tests/Ren.Courses.Tests/Ren.Courses.Tests.csproj -c Release` passes with 0 failures.

## Outcome

Resolved and verified on the `backlog` branch on 2026-12-11.
