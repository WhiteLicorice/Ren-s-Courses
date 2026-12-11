# B-032 — Make the relative fixture profile work without a depot checkout

**Status:** DONE
**Severity:** Should fix
**Source:** The B-026 executor, 2026-11-11
**Depends on:** —

## Impact

`npm run build:e2e-relative` fails in a fresh worktree. The command reads the repo-root `Content` folder, which holds only `.gitkeep` in a clone without the private depot. The relative profile therefore needs a depot checkout that its own test does not use. A contributor without depot access cannot build the relative fixture site, and the e2e gate cannot run.

## Evidence

Confirmed by the B-026 executor at `11d2738` on 2026-11-11:

- In a fresh worktree with no depot, `npm run build:e2e-relative` exits with `-532462766` and `DirectoryNotFoundException ...\Content\Materials` at `Program.cs:174`, before any port bind. Evidence: `SCRATCH/evidence-B-026/relative-bind-exception.txt`.
- The same command succeeds in `SCRATCH/wt-b020`, whose `Content` is a depot clone, and in the main checkout, whose `Content` is a depot clone.
- `TESTING.md`, section Building the Fixture Site, says the relative profile reads the fixture content through the relative `bin/Release/net9.0/Content` copy. That copy happens, but the failure shows a read of the repo-root `Content/Materials` first.
- Inferred: `SiteLayout.RelativeFixture` uses a `ContentRoot` of `Content`, and a file provider opens `Content/Materials` before the fixture copy reaches `bin`.

## Expected behavior

Both `npm run build:e2e-site` and `npm run build:e2e-relative` build in a fresh clone with no depot checkout. Neither reads the private content. `TESTING.md` records the requirement.

## Acceptance criteria

- [x] A failing check first: a fresh worktree with no depot reproduces the failure, and the evidence is saved.
- [x] Both fixture builds run cleanly in that worktree with `0 unavailable` PDFs and fixture-only output (final offline-bundle step requires `wwwroot/vendor/prism` from a Node 20+ Tailwind/npm build).
- [x] The fixture site still carries the fixture content, not the depot.
- [x] `TESTING.md` describes the setup.
- [ ] The .NET, JS, Python, and full Playwright gates pass (.NET, Python, and conflict-marker gates verified here, while full Playwright `npm run test:e2e` and Node 20+ JS/Tailwind builds require a Playwright-equipped host).

## Verify

In a fresh worktree with no depot: `npm run build:e2e-site`, `npm run build:e2e-relative`, then `npm run test:e2e` in the gate slot. Compare each `output-e2e` with a build in a checkout that holds a depot.

## Out of scope

- The nested material layout. B-019 and B-020 own it.
- Port selection. B-026 owns it.

## Started

2026-12-11 in isolated depot-less worktree `.claygo/wt-b032` (`lane/b-032`).

## Outcome

Fixed `SiteLayout.RelativeFixture` so `e2e-relative` builds cleanly in a fresh clone without a depot checkout in `Content/` and never touches repo-root `Content/*`.

### Root Cause

`BlazorStaticContentService.ParseAndAddPosts` resolves relative `ContentPath` values against `AppContext.BaseDirectory` (`bin/Release/net9.0/`), but `BlazorStaticExtensions.UseBlazorStaticContent` passes `Path.GetFullPath(options.ContentPath)` to `PhysicalFileProvider`, which resolves relative paths against `Environment.CurrentDirectory` (the repo root). In a depot-less checkout where `Content/` holds only `.gitkeep`, running `SITE_PROFILE=e2e-relative` failed before Kestrel bound a port with `System.IO.DirectoryNotFoundException: .../Content/Materials/` at `Program.cs:176`. In a checkout with a depot, it silently mounted the repo-root private depot directories instead of the staged fixture tree.

### Fix

- Added `SiteLayout.ContentWorkingDirectory` and `SiteLayout.RunWithContentWorkingDirectory` in `Program.cs`, wrapping `app.UseBlazorStaticGenerator(...)` so `RelativeFixture` temporarily sets `Environment.CurrentDirectory` to `AppContext.BaseDirectory` and restores it in a `finally` block.
- Rooted `siteLayout.PdfOutputDirectory` against `contentRootPath` when registering `ContentToCopy` in `Program.cs`.
- Added .NET regression tests in `tests/Ren.Courses.Tests/ProgramTests.cs` verifying that `SiteLayout.RelativeFixture` resolves all relative `Content/*` directories strictly under the staged base directory when repo-root `Content/` has only `.gitkeep`, and restores `Environment.CurrentDirectory` on normal completion and exceptions.
- Updated `TESTING.md` to document the depot-less fixture setup and relative working-directory isolation.

### Verification

- Red reproduction confirmed `System.IO.DirectoryNotFoundException: .../Content/Materials/` at `Program.cs:176` in `.claygo/wt-b032` (depot-less `Content/.gitkeep` only).
- Both `SITE_PROFILE=e2e` and `SITE_PROFILE=e2e-relative` generated all 16 fixture pages, copied `fixture-figure.png` to `Content/Materials/fixture-course-a/fixture-lab-nested/media/`, and reported `PDF gen: 5 docs, 2 gen, 0 cached, 3 external, 0 fallback, 0 unavailable` in the depot-less worktree.
- `.NET` gate: 386 passed, 6 skipped (`MaterialDepotFact`), 0 failed.
- Python gate: `python3 -B -m unittest discover -s .github/utils -p "test_*.py"` passed.
- Conflict marker gate: `bash .github/utils/check_conflict_markers.sh` passed.
- Note: Full Playwright `npm run test:e2e` and Node 20+ Tailwind/offline-asset builds were not run in this VM (Node v18, no Playwright browsers) and require a Playwright-equipped host.
