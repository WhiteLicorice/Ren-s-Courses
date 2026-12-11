# B-027 — Cache the Tectonic directory that the generator reads

**Status:** IN PROGRESS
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

- [ ] The generator's real Tectonic cache path is named with `file:line`, traced through the call chain.
- [ ] The workflow cache path matches it.
- [ ] A workflow run log after the change shows a restored cache and the folder in use.
- [ ] `PLAYBOOK.md` records the path once, in one place.

## Verify

Read the workflow run log on GitHub after the change. A local build cannot confirm a CI cache restore.

## Out of scope

The build result when a PDF is `unavailable` (B-025).

## Started

Not started.

## Outcome

Not started.
