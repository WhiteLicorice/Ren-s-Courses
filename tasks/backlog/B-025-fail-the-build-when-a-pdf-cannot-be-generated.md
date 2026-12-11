# B-025 — Decide what the build does when a PDF cannot be generated

**Status:** DONE
**Severity:** Should fix
**Source:** The orchestrator, 2026-11-11, from the B-021 and B-010 gate runs.
**Depends on:** —

## Impact

When the Tectonic bundle host refuses a request, the site build reports the PDF as `unavailable` and exits 0. The deploy workflow runs hourly. If the host refuses the runner while a material's PDF is not in the cache, the workflow can publish a page whose Download action has no PDF, with a green run.

The same fault blocks local work. A fresh worktree could not build one fixture PDF for about an hour.

## Evidence

- Executor B-021, fixture build on 2026-11-11, quoted from its message: `PDF gen: 2 docs, 0 gen, 0 cached, 1 external, 0 fallback, 1 unavailable`, with `Tectonic exit 1: could not open format file latex; unexpected HTTP response code 429 Too Many Requests for https://data1.fullyjustified.net/tlextras-2022.0r0.tar.index.gz`. The build exit code was 0.
- Executor B-021, production build in the same worktree, from `report-B-021.md`: `PDF gen: 62 docs, 0 gen, 3 cached, 1 external, 0 fallback, 58 unavailable`, exit 0.
- Confirmed by the orchestrator: `curl -I` on that URL returned 429 at 09:49 and 09:57, and 200 at 09:52.
- Confirmed by an executor count: the Tectonic cache held the same 843 files in the main checkout and in each worktree. A warm cache did not stop the request.
- Not confirmed: the executor's claim that Tectonic 0.16.9 accepts `--only-cached` and that the generator does not pass it. Read the Tectonic documentation and `PdfGeneratorService.cs` first.
- Not confirmed: whether the deploy workflow has ever published a page with a missing PDF for this reason. Read the workflow logs for a `PDF gen:` line with `unavailable` above 0.

## Expected behavior

Decide and implement:

1. The deploy build fails, or keeps the last good PDF, when a PDF is `unavailable`. It never publishes a Download action with no file behind it and a green run.
2. A local build can generate a PDF without the network when the Tectonic cache already holds what the document needs.

The generator lives in `RensMarkdownTemplates`. A generator change lands there first, with its own tests. See `PLAYBOOK.md:109`.

## Acceptance criteria

- [x] The two unconfirmed claims above are confirmed or refuted, with the source quoted.
- [x] A failing test first for each behavior that changes.
- [x] The workflow cannot deploy with `unavailable` above 0 unless the owner chose that.
- [x] `PLAYBOOK.md` and `TESTING.md` record the host limit and the offline path.

## Verify

The gates in `TESTING.md`, and the test suite of `RensMarkdownTemplates` when the generator changes.

## Out of scope

A mirror of the Tectonic bundle.

## Started

Base commit: `1efb0c3` on `staging`.

## Outcome

- Confirmed offline Tectonic support is already implemented in pinned `RensMarkdownTemplates` (`73177c3`): `PdfGeneratorService.cs:55-56,103-110,574-575,602-615` passes `--only-cached` when `PDF_TECTONIC_ONLY_CACHED=1` and reads `PDF_TECTONIC_CACHE_DIR`.
- Added `.github/utils/check_pdf_generation.py` and 6 unit tests in `.github/utils/test_check_pdf_generation.py` verifying that `unavailable == 0` passes while `unavailable > 0` (including HTTP 429 failures), missing `PDF gen:` summaries, and `PDF generation failed.` fail with exit code 1.
- Wired `check_pdf_generation.py` into both `Build for Netlify` and `Build for GitHub Pages` in `.github/workflows/build-and-publish.yml` (with `set -o pipefail` and `tee`) so CI aborts before deploying if any PDF is unavailable.
- Documented the host 429 limit, offline cache path, and CI guard in `PLAYBOOK.md` and `TESTING.md`. Verified `.github/utils` Python tests (`68/68`), board validator (`49` records), board tests (`9/9`), conflict-marker check (`0` markers), and Jest (`16/16` suites, `297/297` tests).
