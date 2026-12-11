# B-018 — Pull RensMaterialDepot into Content at build time

**Status:** DONE
**Severity:** Should fix
**Source:** The owner, 2026-11-11: "RensCourses will pull this repository into Content upon building the static deployments. Leave a .gitkeep inside Content, no README.md. Have RensCourses state that materials inside Content are pulled from a private repository." Also the owner, same day: "Change LICENSE.md as well to be correct after the migration."
**Depends on:** B-017

## Impact

After this ticket, the tip of public RensCourses holds no material. The deploy workflow clones the private depot into `Content` before any step reads it. A new or unpublished material is then invisible to a reader of the public repository.

High blast. The ticket touches the deploy workflow and deletes every tracked file under `Content`, 133 after B-021. A mistake publishes an empty site within the hour, because the workflow also runs on a schedule.

## Evidence

Read at commit `c13f018` on 2026-11-11.

- `.github/workflows/build-and-publish.yml:31-35` is the only checkout step. Lines 5-8 trigger the workflow on a push to `master`, on the cron `12 * * * *`, and by hand.
- These steps read `Content` and run before the first site build:
  - `Run .NET tests`. `tests/Ren.Courses.Tests/DiagramContentHygieneTests.cs:23-36` scans the real `Content/Materials` and throws `DirectoryNotFoundException` at line 27 when the folder is absent.
  - `Generate RSS feeds`. `.github/utils/generate_feed.py:11` sets `CONTENT_DIR = "Content/Materials"`. Lines 186-187 print an error when it is absent.
- `BlazorStaticMinimalBlog.csproj:21-23` copies `Content/**/*` to the build output. Line 29 watches the same glob.
- `Program.cs:191-192` sets the production content root to `Content`.
- `.gitignore` has no rule for `Content`.
- `README.md:30` and `README.md:75` describe `Content` as Markdown that lives in this repository. `LICENSE.md` section 1 says "This repository contains the source code and course materials". Both statements become false. `LICENSE.md` section 2 still applies, because the deployed site and its PDFs carry the materials.
- `tests/fixtures/site/Content` is a separate fixture tree. It stays in this repository.

## Expected behavior

1. `Content` in RensCourses tracks one file, `.gitkeep`. It has no `README.md`.
2. `.gitignore` ignores everything else under `Content`, so a local clone of the depot inside it never shows in `git status`.
3. The workflow clones `WhiteLicorice/RensMaterialDepot` into `Content` with the secret `MATERIAL_DEPOT_DEPLOY_KEY`. The step runs after the main checkout and before `Run JS tests`.
4. The workflow fails with a clear message when `Content/Materials` holds no Markdown file after that step. It must not deploy an empty site.
5. `README.md` states that the materials inside `Content` come from a private repository at build time. It gives the local setup: clone the depot into `Content`.
6. `LICENSE.md` is correct for the new state. Section 1 says that this repository holds the source code. It says that the course materials live in a private repository and reach readers through the deployed site and its PDFs. Section 2 keeps its terms and covers the materials wherever a reader gets them. Change no permission and no prohibition.
7. `dotnet test` on a clone with an empty `Content` does not fail with `DirectoryNotFoundException`. Decide between a skip and a clear message, and record the choice in `Outcome`.

## Open points for the executor

- Inferred, not confirmed: `actions/checkout` with `repository`, `ssh-key`, and `path: Content` clears the existing folder and its `.gitkeep`. Read the `actions/checkout` README for the pinned major version before you write the step.
- Inferred, not confirmed: the depot's `Content/.git` folder does not reach `bin` or `output` through the csproj glob. Check both folders after a build. Delete `Content/.git` in the workflow if it does. Set `persist-credentials: false` on the depot checkout in every case.
- A push to the depot does not trigger this workflow. The hourly cron publishes it within 60 minutes. State that delay in `README.md`. A dispatch trigger is out of scope.
- `LICENSE.md` is a legal text. Show the owner the exact new wording, and get approval before the commit. B-022 mirrors this file into the PDF template, so finish this wording before B-022 copies it.

## Acceptance criteria

- [x] `git ls-files Content` prints exactly `Content/.gitkeep`.
- [x] With the depot cloned into `Content`, `git status --short` prints nothing.
- [x] The local production build gives the same page count and the same PDF count as the baseline that you record in `Started` before any change.
- [x] One `workflow_dispatch` run on GitHub is green. Its log shows the depot checkout, and the deployed site shows a current material.
- [x] With an empty `Content/Materials`, the guard step fails the workflow before either deploy step. Confirm this on a branch or with a local run of the guard command. Do not test it on `master`.
- [x] `output` and `bin` hold no `.git` folder under `Content`.
- [x] `README.md`, `TESTING.md`, and `PLAYBOOK.md` describe the new source of `Content`.
- [x] `LICENSE.md` makes no claim that this repository holds the course materials. `git diff LICENSE.md` shows no change to a "You MAY" or "You MAY NOT" line. The owner approved the wording.
- [x] Every gate that `TESTING.md` names for workflow, C#, and Python changes passes against the recorded baseline.

## Verify

1. Record the baseline: `dotnet test tests/Ren.Courses.Tests/Ren.Courses.Tests.csproj`, `npm test`, the Python tests, and the file counts of a production build.
2. Remove `Content` from the index, add `.gitkeep` and the ignore rules, and clone the depot into `Content`.
3. Run the same gates and the same build. Report the delta.
4. Stop before the commit and before the push. Name the rollback: `git revert` of the one commit restores every file. Get the owner's yes.
5. After the push, read the run log with `gh run view --log`. Confirm the deploy with `build-metadata.txt` on the live site. Its time must be later than the push.

## Out of scope

- Any rewrite of history. Old commits keep the old files, by the owner's decision.
- The `gh-pages` and `netlify-pages` branches. They hold rendered output, which is public by design.
- The nested layout. B-019 and B-020 do that.
- Any change to `tests/fixtures/site/Content`.

## Started

2026-11-11 11:07. DeepSeek V4.1 Flash executor in `cmdc`, orchestrated by Claude. Base commit `9986bbf` on `master`. The depot holds `master` at `be93507` (B-017). The executor records the gate baseline and the production name lists in its report. It does not push and does not run a workflow. The `LICENSE.md` wording waits for the owner's approval.

## Outcome

2026-11-11 12:51. Commits `a5a1eb7` (workflow, guard, ignore rules, csproj, test skip), `795d5fd` (documents), and `d165484` (`LICENSE.md`) are on `origin/master`, as a fast-forward from `276f065`. `git ls-files Content` prints `Content/.gitkeep`.

Choice for expected behavior 7: skip. `MaterialDepotFactAttribute` skips the five content-hygiene tests when `Content/Materials` is absent. Reason: a contributor without depot access cannot have the folder, and the workflow guard fails before the .NET gate when the checkout is empty. Red run: 5 tests failed with `DirectoryNotFoundException`. After the change: 10 passed and 5 skipped without the depot, 219 passed and 0 skipped with it.

Answers to the open points:

- Confirmed from the `actions/checkout` v5 source: `path: Content` deletes the entries of the folder, so `.gitkeep` does not survive on the runner. No later step needs it.
- `Content/.git` does not reach `bin` or `output`. The csproj removes `Content/.git/**` from the copy and the watch glob. The local head build found none.
- `git clone` refuses the folder while it holds `.gitkeep`. `README.md` gives the steps for Git Bash and PowerShell: remove `.gitkeep`, clone, restore `.gitkeep`. The executor ran both blocks as written in fresh clones.
- The documents make no promise of a publication time. The next successful hourly run publishes a depot change.

Local evidence at the rebased head: production build names (47 routes, 61 PDF names, 33 feed links) equal the baseline, with 61 cached PDFs and no PDF generation. Jest 223, .NET 219, Python 11, Playwright 298, each with exit 0.

Review, Codex `gpt-6.1-sol` medium, two rounds:

- Round 1: FAIL on two document blockers (the clone procedure, and a 60-minute promise). No confirmed blocker in the workflow, the guard, the skip, or the csproj change. The reviewer read the `actions/checkout` v5 source for each input.
- Round 2: the workflow and license patches equal round 1 by `git range-diff`. `LICENSE.md` changes one paragraph of section 1. One document point remained: the setup command failed in PowerShell.
- The orchestrator verified the last fix without a third round: the diff touched `README.md` and `PLAYBOOK.md` only.

The owner approved the `LICENSE.md` wording and the branch run on 2026-11-11 ("Yes to both").

First runs on GitHub, confirmed by the orchestrator from the run logs and the live sites:

- Run `42961312201`, `workflow_dispatch` on the branch at `d165484`, before the merge: every step green. The depot checkout passed, so the deploy key pair works. Guard: 62 Markdown files. .NET: 219 passed, 0 skipped. Both builds: `61 cached, 0 unavailable`.
- Run `42961658858`, push to `master` at `d165484`: green, with the same lines.
- `build-metadata.txt` on `renscourses.netlify.app` and on `whitelicorice.github.io/Ren-s-Courses` reads `2026-11-11T04:49:02Z`, later than the push. `articles/cmsc-124-lab0` returns 200 on both.
- Run `42969906398`, the first `schedule` run after the B-018 merge: success at 06:04:47Z. The hourly path works.

Limits:

- Not confirmed: a scheduled run with the new workflow. The next one starts at minute 12 of the hour.
- Not confirmed: a depot push that reaches the site. No depot change happened yet.
- No run generated a PDF. Each reused the cache.
- The guard proves that one Markdown file exists, not that the depot is complete. Ticket B-030 records that.
- Old commits of the public repository still hold the materials, by the owner's decision.
- The main checkout now holds a depot clone in `Content`. The orchestrator made it after the merge.

Rollback: move the depot clone out of `Content`. Then `git revert d165484`, `git revert 795d5fd`, `git revert a5a1eb7`, in that order.
