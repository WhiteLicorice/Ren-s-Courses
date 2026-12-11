# B-066 — Wave 6 RensMarkdownTemplates csproj, HTTP disposal, and CLI parsing nits

**Status:** DONE
**Severity:** Nice to have
**Source:** Wave 6 Ponytail RensMarkdownTemplates audit on 2026-12-11.
**Depends on:** —

## Impact

Three minor cleanup items remain in `Dependencies/RensMarkdownTemplates`: a no-op `<InternalsVisibleTo>` property in the library `.csproj`, an undisposed `HttpResponseMessage` during toolchain download, and uncaught `ArgumentException` / unvalidated unknown flags in CLI argument parsing.

## Evidence

- `src/RensMarkdownTemplates/RensMarkdownTemplates.csproj:6`: `<InternalsVisibleTo>` inside `<PropertyGroup>` is a no-op (duplicates `Properties/AssemblyInfo.cs:3`).
- `src/RensMarkdownTemplates/Services/ToolchainProvider.cs:183-185`: `var response = await client.GetAsync(...)` with `HttpCompletionOption.ResponseHeadersRead` should use `using var response`.
- `src/RensMarkdownTemplates.Cli/Program.cs:19, 131-152`: `ParseArguments` throws uncaught `ArgumentException` and ignores unrecognized `--key` flags.

## Expected behavior

- Remove the dead `<InternalsVisibleTo>` property (or move it to `<ItemGroup>` and delete `AssemblyInfo.cs`).
- Dispose `HttpResponseMessage` with `using var response` in `ToolchainProvider.BootstrapToolAsync`.
- Catch `ArgumentException` in CLI `Program.cs` to print usage and return exit code `2`, and reject unknown flags.

## Acceptance criteria

- `dotnet test tests/RensMarkdownTemplates.Tests/RensMarkdownTemplates.Tests.csproj -c Release` passes with 0 failures.

## Outcome

Resolved and verified on the `backlog` branch on 2026-12-11.
