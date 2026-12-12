# B-070 — Wave 7 RensMarkdownTemplates test helper, cache dedup, and pipeline hash nits

**Status:** DONE
**Severity:** Nice to have
**Source:** Wave 7 Ponytail audit on 2026-12-11.
**Depends on:** —

## Impact

Five minor polish items were identified in the Wave 7 Lane 6 audit of `RensMarkdownTemplates` at `95d241f`. None affect current CI or PDF generation correctness.

## Evidence

- `tests/RensMarkdownTemplates.Tests/KeepStepRenderTests.cs:102, 148, 153`: Three test failure assertion messages contain prose semicolons.
- `src/RensMarkdownTemplates/Services/PdfGeneratorService.cs:1600-1604`: `src.MediaPaths.Select(asset => asset.SourcePath).Distinct(StringComparer.OrdinalIgnoreCase)` deduplicates media paths case-insensitively even on case-sensitive filesystems instead of matching `OperatingSystem.IsWindows()`.
- `tests/RensMarkdownTemplates.Tests/KeepStepRenderTests.cs:138-139` and `tests/RensMarkdownTemplates.Tests/Wave4AuditRegressionTests.cs:593-597`: Redirected stdout and stderr streams are read sequentially rather than concurrently, risking a pipe-buffer deadlock on verbose failure output.
- `tests/RensMarkdownTemplates.Tests/KeepStepRenderTests.cs:108`: `Render(string name, double stepPt, int fillerPt = 0)` accepts `name` without using it.
- `scripts/Convert-All.ps1:112-121`: `$pipelineFiles` omits `.puppeteerrc.cjs` from the pipeline cache hash.

## Why this does not block the current wave

GitHub Actions CI on `RensMarkdownTemplates` `master` (`95d241f`) is green (`id=48768210101`), and all security, path-containment, and fixture-hygiene checks pass.

## Expected behavior

- Replace the three semicolons in `KeepStepRenderTests.cs` failure messages with periods or colons.
- Use OS-appropriate path casing for cache fingerprint deduplication in `PdfGeneratorService.cs`.
- Read redirected stdout and stderr concurrently in test process helpers.
- Remove the unused `name` parameter in `KeepStepRenderTests.Render` and include `.puppeteerrc.cjs` in `Convert-All.ps1` `$pipelineFiles`.

## Promotion condition

Promote during the next maintenance pass on `RensMarkdownTemplates`.

## Acceptance criteria

- `dotnet test -c Release` and CI on `RensMarkdownTemplates` pass with 0 failures.

## Outcome

Resolved and verified on the `backlog` branch on 2026-12-11.
