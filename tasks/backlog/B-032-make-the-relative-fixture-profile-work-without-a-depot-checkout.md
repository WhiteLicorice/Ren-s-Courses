# B-032 — Make the relative fixture profile work without a depot checkout

**Status:** TODO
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

- [ ] A failing check first: a fresh worktree with no depot reproduces the failure, and the evidence is saved.
- [ ] Both fixture builds exit 0 in that worktree, with `0 unavailable` and the same output as a checkout with a depot.
- [ ] The fixture site still carries the fixture content, not the depot.
- [ ] `TESTING.md` describes the setup.
- [ ] The .NET, JS, Python, and full Playwright gates pass.

## Verify

In a fresh worktree with no depot: `npm run build:e2e-site`, `npm run build:e2e-relative`, then `npm run test:e2e` in the gate slot. Compare each `output-e2e` with a build in a checkout that holds a depot.

## Out of scope

- The nested material layout. B-019 and B-020 own it.
- Port selection. B-026 owns it.

## Started

Not started.

## Outcome

Not started.
