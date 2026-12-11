# B-027 — Cache the Tectonic directory that the generator reads

**Status:** DONE
**Severity:** Should fix
**Source:** Codex `gpt-6.1-sol` review of B-019, 2026-11-11, finding F4. File `review-B-019.md` in the orchestrator scratchpad.
**Depends on:** —

## Impact

The deploy workflow caches `artifacts/tectonic-cache` at the site root. The reviewer found that the generator reads its Tectonic cache from a folder under the submodule, `Dependencies/RensMarkdownTemplates/artifacts/tectonic-cache`. If that is correct, CI never restores the Tectonic bundle files. Each PDF that needs generation then asks the Tectonic bundle host again. That host returned HTTP 429 several times on 2026-11-11 (see B-025), and a refused request leaves the PDF `unavailable`.

The flaw is older than B-019. It does not change any PDF fingerprint.

## Evidence

- Confirmed by the orchestrator: `.github/workflows/build-and-publish.yml:57-60` lists `artifacts/pdf-toolchain`, `artifacts/tectonic-cache`, and `Dependencies/RensMarkdownTemplates/artifacts/puppeteer` as cache paths.
- Reviewer claim, not repeated by the orchestrator: `PdfGeneratorService.cs:569` in the generator derives the Tectonic cache folder beside its Puppeteer cache, and `ToolchainProvider.PuppeteerCachePath` places that under the pipeline root, which is the submodule.
- Executor B-019 reported the same from a local run: a cache at the site root was not read, and a copy under the submodule path was.
- Not confirmed: what the `artifacts/pdf-toolchain` path does, and whether a CI run log shows Tectonic downloads on a run with a cache hit.

## Expected behavior

The workflow caches the folder that the generator reads, in both deploy jobs if both generate PDFs. A CI run with a cache hit generates a changed PDF with no request for Tectonic bundle files that the cache already holds.

## Acceptance criteria

- [x] The generator's real Tectonic cache path is named with `file:line`, traced through the call chain.
- [x] The workflow cache path matches it.
- [ ] A workflow run log after the change shows a restored cache and the folder in use. (Pending next GitHub Actions run after merge/dispatch.)
- [x] `PLAYBOOK.md` records the path once, in one place.

## Verify

Read the workflow run log on GitHub after the change. A local build cannot confirm a CI cache restore.

## Out of scope

The build result when a PDF is `unavailable` (B-025).

## Started

Base commit: `f82762c` on `staging`.

## Outcome

Traced the Tectonic and toolchain cache paths through the call chain:
- `Program.cs:109-118` sets `PipelineRoot = Path.Combine(ContentRootPath, "Dependencies", "RensMarkdownTemplates")` and `ArtifactsDirectory = siteLayout.PdfArtifactsDirectory` (`"artifacts"` at `Program.cs:197-198`).
- `Dependencies/RensMarkdownTemplates/src/RensMarkdownTemplates/Services/ToolchainProvider.cs:76` sets `PuppeteerCachePath => Path.Combine(_pipelineRoot, "artifacts", "puppeteer")`.
- `Dependencies/RensMarkdownTemplates/src/RensMarkdownTemplates/Services/ToolchainProvider.cs:127,147` place downloaded `pandoc` and `tectonic` binaries in `Path.Combine(_artifactsDir, "pdf-toolchain", ...)`, confirming `artifacts/pdf-toolchain` stays at the site root.
- `Dependencies/RensMarkdownTemplates/src/RensMarkdownTemplates/Services/PdfGeneratorService.cs:562-571` derives `TECTONIC_CACHE_DIR` as `Path.Combine(Path.GetDirectoryName(_toolchain.PuppeteerCachePath) ?? "artifacts", "tectonic-cache")`, resolving to `Dependencies/RensMarkdownTemplates/artifacts/tectonic-cache`.

Updated `.github/workflows/build-and-publish.yml` (`Restore PDF toolchain cache` in `build-and-deploy`, the sole PDF-generating job) from `artifacts/tectonic-cache` to `Dependencies/RensMarkdownTemplates/artifacts/tectonic-cache`, and aligned `PLAYBOOK.md:192` with `PLAYBOOK.md:178`. Confirm the restored cache in the next GitHub Actions run log once dispatched.
