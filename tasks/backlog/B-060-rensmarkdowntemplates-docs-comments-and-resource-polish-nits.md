# B-060 — RensMarkdownTemplates docs, comments, and minor resource polish nits

**Status:** DONE
**Severity:** Nice to have
**Source:** Wave 5 Ponytail and copy audit of `WhiteLicorice/RensMarkdownTemplates` on 2026-12-11 (cross-repo backlog item).
**Depends on:** —

## Impact

Minor documentation, comment, project-file, and resource-disposal polish items remain in the `RensMarkdownTemplates` submodule repository.

## Evidence

- `README.md`: Document the 6- or 7-column with header-row requirement for `::: {.study-schedule}` (`templates/default/wide-table.lua:49-52`).
- Stale or informal comments and fixture title: `templates/default/wide-table.lua:115-119`, `templates/default/wide-table.lua:242` (capitalize `"Close"` after the period), `templates/default/code-block.lua:7`, `src/RensMarkdownTemplates/Models/PdfConfig.cs:4`, `src/RensMarkdownTemplates/Services/PdfGeneratorService.cs:500`, and `tests/fixtures/mermaid.md:9-16`.
- `src/RensMarkdownTemplates/RensMarkdownTemplates.csproj:6` and `Properties/AssemblyInfo.cs:3`: Remove ineffective `<InternalsVisibleTo>` inside `<PropertyGroup>` or consolidate to `<ItemGroup>`.
- Minor hygiene: Dispose `HttpResponseMessage` in `ToolchainProvider.cs:183`, catch `UnauthorizedAccessException` in `PdfGeneratorService.ResolveCanonicalPath`, use a unique GUID suffix for `$temporaryState` in `scripts/Convert-All.ps1:192`, and remove unused `stateFiles` in `PdfGenerationTests.cs:1358`.

## Expected behavior

- All four polish groups are resolved in `WhiteLicorice/RensMarkdownTemplates` and synced to consumers.

## Acceptance criteria

- `dotnet test tests/RensMarkdownTemplates.Tests/RensMarkdownTemplates.Tests.csproj -c Release` passes with 0 failures.

## Outcome

Resolved and verified on the `backlog` branch on 2026-12-11.
