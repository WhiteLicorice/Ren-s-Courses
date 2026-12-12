# B-076 — Wave 8 RensMarkdownTemplates test helper stdout, SHA256 disposal, and comment nits

**Status:** DONE
**Severity:** Nice to have
**Source:** Wave 8 Ponytail RensMarkdownTemplates audit on 2026-12-11.
**Depends on:** —

## Impact

Three minor polish items were identified in `RensMarkdownTemplates` at `95d241f`. None affect current CI or PDF generation correctness.

## Evidence

- `tests/RensMarkdownTemplates.Tests/Wave2AuditRegressionTests.cs:617, 624-627` and `tests/RensMarkdownTemplates.Tests/Wave3AuditRegressionTests.cs:624, 631-634`: `RunPandocTemplateAsync` sets `RedirectStandardOutput = true` without draining stdout before `WaitForExitAsync()`.
- `scripts/Convert-All.ps1:94, 127, 171`: `[Security.Cryptography.SHA256]::Create().ComputeHash(...)` creates `IDisposable` `SHA256` instances without disposing them.
- `tests/RensMarkdownTemplates.Tests/PdfGenerationTests.cs:53`: Comment references `CourseFrontMatter.Pdf` instead of `MarkdownFrontMatter.Pdf`.

## Why this does not block the current wave

GitHub Actions CI on `RensMarkdownTemplates` `master` (`95d241f`) is green (`id=48768210101`).

## Expected behavior

- Either omit `RedirectStandardOutput = true` or drain stdout concurrently in `Wave2AuditRegressionTests.cs` and `Wave3AuditRegressionTests.cs`.
- Dispose `SHA256` instances in `try`/`finally` blocks in `scripts/Convert-All.ps1`.
- Update `PdfGenerationTests.cs:53` comment to `MarkdownFrontMatter.Pdf`.

## Promotion condition

Promote during the next maintenance pass on `RensMarkdownTemplates`.

## Acceptance criteria

- `dotnet test -c Release` and CI on `RensMarkdownTemplates` pass with 0 failures.

## Outcome

Resolved and verified on the `backlog` branch on 2026-12-11.
