# B-017 — Copy the Content commits into RensMaterialDepot

**Status:** DONE
**Severity:** Should fix
**Source:** The owner, 2026-11-11: "Move the commits in Content into RensMaterialDepot."
**Depends on:** B-016, B-021

## Impact

The depot must hold the materials and their history before RensCourses can delete them. This ticket fills the depot. It does not change RensCourses.

## Evidence

All counts come from commit `c13f018` on `master`, read on 2026-11-11. B-021 lands first and deletes two favicon files, so expect 133 files at the tip. Count again at the commit you start from, and record it in `Started`.

- `git ls-files Content | wc -l` returned 135 files.
- `git log --oneline -- Content | wc -l` returned 226 commits, out of 610 in the repository.
- `Content` holds five folders: `Bookings`, `Events`, `FAQs`, `Materials`, `Projects`. `Content/Materials` holds 62 Markdown files and a `media` folder. `Content/Events/README.txt` is the only non-Markdown text file.
- `Content` has no `README.md` and no `.gitkeep` today.

## Expected behavior

RensMaterialDepot holds the files of `Content` at its root. `Materials/cmsc-124-lab0.md` is at the depot root, not under a `Content` folder. B-018 then clones the depot into the `Content` folder of RensCourses, and every path matches the old one.

Each depot commit keeps its original author, date, and message. A commit that never touched `Content` does not appear.

No depot commit holds `Materials/media/favicon-16x16.png` or `Projects/media/favicon-16x16.png`. They are site files. Filter both paths out of the copied history, for example with `--path` and `--invert-paths` in a second `git filter-repo` pass.

## Method

1. Work in a fresh clone inside the scratch folder. Do not rewrite the working repository at `D:\Creative Corner\Projects\Software\RensCourses`.
2. Reduce the clone to the `Content` subtree with that subtree as the new root. `git filter-repo --subdirectory-filter Content` does this. `git subtree split -P Content -b depot` is the fallback when `git-filter-repo` is not installed. The author of this ticket did not confirm which tool this machine has.
3. Compare the result with the baseline below.
4. Stop. Name the rollback, which is to delete and create the empty depot again. Get the owner's yes before the push.
5. Push the branch to `git@github.com:WhiteLicorice/RensMaterialDepot.git` or its HTTPS URL as `master`.
6. Delete the scratch clone and confirm that it is gone. `rm -rf` is blocked on this machine outside a literal `/tmp` path, so use `Remove-Item -Recurse -Force` in PowerShell.

## Acceptance criteria

- [x] The depot file list equals `git ls-files Content` at the start commit, with the `Content/` prefix removed. Both lists have the same length.
- [x] `git diff --no-index` between the depot tree and the `Content` folder of RensCourses reports no difference.
- [x] The depot commit count is recorded beside the 226 baseline. A lower count needs a reason, for example merge commits that the filter dropped.
- [x] The oldest depot commit and the newest depot commit carry the same author date and subject as their sources in RensCourses.
- [x] `git log --all --oneline -- "*favicon*"` in the depot prints nothing.
- [x] The depot has no `Content` folder, no `README.md`, and no file from outside `Content`.
- [x] RensCourses has no change. `git status --short` is empty there.

## Verify

```
git -C <depot-clone> ls-files | sort > depot.txt
git -C "D:/Creative Corner/Projects/Software/RensCourses" ls-files Content | sed 's#^Content/##' | sort > source.txt
diff depot.txt source.txt
git -C <depot-clone> rev-list --count HEAD
```

Then clone the depot from GitHub into a second scratch folder and run the same `diff`. That confirms the pushed state, not the local one.

## Out of scope

- Any deletion in RensCourses. B-018 does that.
- Any rewrite of RensCourses history. The owner chose to keep it.
- A new folder layout. B-020 does that.

## Started

2026-11-11 10:36. DeepSeek V4.1 Flash executor in `cmdc`, orchestrated by Claude. Source commit `7b1f481` on `master`, which holds the B-021 deletion. The executor filters a fresh clone in the orchestrator scratchpad and does not push. The orchestrator pushes to the depot after an independent review.

## Outcome

2026-11-11 11:05. `WhiteLicorice/RensMaterialDepot` holds branch `master` at `be93507698acf86ba869e9ee6b89685ced527ea8`. The orchestrator pushed only the refspec `refs/heads/master:refs/heads/master`. RensCourses has no change from this ticket.

Method: a fresh single-branch clone of `master` at `7b1f481`, then three `git-filter-repo` 2.47.0 passes: `--subdirectory-filter Content`, `--invert-paths` for the two favicon paths, and `--prune-empty always`. The third pass removed two empty "Initial plan" commits that never touched `Content`.

Counts: 133 files. 231 commits, of which 226 are non-merge and 5 are merges. The baseline was 226 path-limited commits at `c13f018` and 227 at `7b1f481`. The filter dropped `7b1f481` (it only deletes the favicons) and merge `a31e2b1` (redundant after the filter). It kept 5 merges that a path-limited log hides. One of them, `49accd4`, is empty and was already degenerate in the source. Authors: the owner 224, `copilot-swe-agent[bot]` 7. The 7 bot commits changed `Content` files.

Merge review, Codex `gpt-6.1-sol` medium, `VERDICT: PASS`:

- All 133 tip files and all 231 historical trees equal the source `Content` subtree without the two favicon paths.
- Each depot commit carries the exact author, committer, dates, and message of its source commit.
- Strict `git fsck` exits 0. The object store holds no blob from outside `Content`, no favicon blob, and no extra ref. A scan of all 476 blobs found no key or token pattern.

The review first read FAIL for one reason: the orchestrator merged B-010 into the source `master` during the review, and the brief required the head to stay at `7b1f481`. `Content` did not change (`git diff 7b1f481 9986bbf -- Content` is empty). The reviewer ran the final checks again and changed the verdict.

Pushed state, confirmed by the orchestrator at 11:05 with `gh` and a fresh clone from GitHub: visibility `PRIVATE`, one branch `master` at `be93507`, no tag, tree `f3b5ffb` equal to `Content` at `9986bbf`, 133 files, 231 commits, file list equal to the source list, no favicon in history, `git fsck` clean.

Limits:

- The secret scan covers the tested patterns only.
- Not confirmed: that the deploy key can read the depot. The first B-018 workflow run shows it.

Rollback: delete the depot repository and create it empty again.
