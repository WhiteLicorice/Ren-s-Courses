# B-026 — Let two site builds run at once on one machine

**Status:** DONE
**Severity:** Nice to have
**Source:** The orchestrator, 2026-11-11, from three executors that built in separate worktrees.
**Depends on:** —

## Impact

The static site build starts a web host on port 5000. Two builds on one machine clash, even in separate worktrees. Agents that work on separate tickets must therefore build one at a time, which made the build part of the shared gate slot on 2026-11-11.

## Evidence

- Executor B-021, 2026-11-11, from `report-B-021.md`: `npm run build:e2e-site` first failed with `address already in use` on port 5000. A retry succeeded once the port was free.
- Executor B-010 reported the same clash on its first fixture build.
- Not confirmed by the orchestrator: where the port is set, and whether static generation needs a bound port at all. Read `Program.cs` and the BlazorStatic documentation first.
- One executor rebuilt with `ASPNETCORE_URLS=http://127.0.0.1:5057` and reported a successful build. The PDF fault in that run came from the Tectonic host (B-025), not from the port.

## Expected behavior

A build takes a free port, or takes the port from one documented setting, so that two builds in two checkouts do not clash. `tests/fixtures/site/build.js` and `TESTING.md` use and describe that setting.

## Acceptance criteria

- [x] The source of port 5000 is named, with `file:line`.
- [x] Two fixture builds in two worktrees run at the same time and both exit 0.
- [x] `TESTING.md` records how to run builds side by side.

## Verify

Run two `npm run build:e2e-site` commands at once in two worktrees. Compare each `output-e2e` with a single build.

## Out of scope

The Playwright server port 8081.

## Started

Not started.

## Outcome

DONE 2026-11-11. Branch `b-026-parallel-builds` was squash merged as `34793bb fix: give each fixture build its own free port` and pushed in `d708f51..34793bb`.

Port source, confirmed: port 5000 is the Kestrel default, not a repository setting. `Program.cs:176` calls `app.Run()` with no URL. No `Urls`, `ASPNETCORE_URLS`, `UseUrls`, or `Kestrel:Endpoints` exists at base `11d2738`. The launch profile URLs do not apply because the fixture build uses `--no-launch-profile`. A bound port is required: BlazorStatic calls `GenerateStaticPages(app.Urls.First())` and fetches each page over HTTP.

Fix: `tests/fixtures/site/build.js` sets `ASPNETCORE_URLS='http://127.0.0.1:0'`, so Kestrel binds a free loopback port. Production keeps its old behavior.

Merge review:

- Executor: `exec-b026`, DeepSeek V4.1 Flash in `cmdc`, worktree `SCRATCH/wt-b026`.
- Reviewer: Codex `gpt-6.1-sol` medium. Round 1 PASS on the code, FAIL on evidence: the report claimed byte equality from file-name lists. Round 2 FAIL on one evidence reference: it cited stale manifests.
- The executor added a SHA-256 content comparator and proved it three ways: identical trees give 0 differing lines, one changed byte under the same name gives 2, and the old name-only check on the same pair gives 0. It also fixed two setup causes the comparator exposed.
- The orchestrator verified the retained evidence independently: left and right manifests hold 118 lines each with the same SHA-256, and `recompare-final.txt` shows 0 differing lines for left-vs-right, baseline-vs-left, and baseline-vs-right.
- Concurrency proof: both builds started before either wait, exited 0, bound `127.0.0.1:49768` and `:49769`, and produced byte-identical trees.
- Master gates on `34793bb`: Jest 223, .NET 271 with 0 skipped, Python 14, absolute fixture build exit 0 on `127.0.0.1:58907`, relative fixture build exit 0 on `127.0.0.1:58955`, both `0 unavailable`, and Playwright 336 passed. The master run is the clean-tree run.
- Workflow `42997125249` green. Both `build-metadata.txt` files read `2026-11-11T09:40:28Z`, after the 09:40:17Z push.

Limits:

- The fix covers the fixture build. A plain production `dotnet run` still takes port 5000, so two production builds still clash.
- The executor's Playwright gate ran with its harness script inside the worktree, whose comment word `isolate` made Tailwind emit a spurious rule. The authoritative run is the master gate above, from a clean tree.
- Hash equality is practical byte equality, not a collision proof.
- `TESTING.md` records the side-by-side procedure.
