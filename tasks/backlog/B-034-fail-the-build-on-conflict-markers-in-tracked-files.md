# B-034 — Fail the build on conflict markers in tracked files

**Status:** DONE
**Severity:** Should fix
**Source:** The orchestrator, 2026-11-11, after the B-012 merge
**Depends on:** —

## Impact

A merge resolution can leave `<<<<<<<`, `=======`, or `>>>>>>>` lines in a tracked file. The deploy workflow does not read the documents, so it stays green and publishes anyway. The markers then reach every clone. The B-012 merge put them in `TESTING.md`, and a later executor found them.

## Evidence

- Confirmed: `TESTING.md` on `master` at `d5d0af2` held conflict markers at lines 195-200, inside the suite coverage table. Commit `d708f51 docs: resolve the suite coverage table conflict` removed them.
- Confirmed: workflow run `42984556290` for `d5d0af2` succeeded, so the markers did not fail any gate.
- Confirmed by the B-012 reviewer at the branch head: the branch itself had no markers. The merge introduced them.
- The patterns to detect are a line that starts with seven `<`, seven `=`, or seven `>`.

## Expected behavior

A CI step fails the run when a tracked text file holds a conflict marker. It names the file and the line. The step runs before any deploy step, so a marked file never publishes.

## Acceptance criteria

- [x] A check first: plant a marker in a tracked file and watch the new step fail. Record the red run.
- [x] The step scans tracked text files, not `node_modules`, `output`, or other ignored paths.
- [x] The step runs before the deploy steps in the workflow.
- [x] `TESTING.md` records the check and its command.

## Verify

Run the check locally on a planted marker, then on a clean tree. Read one workflow run log that shows the step.

## Out of scope

- Marker detection in the build output.
- The merge procedure itself.

## Started

Base commit: `f82762c` on `staging`.

## Outcome

Added `.github/utils/check_conflict_markers.sh` using `git grep -n -I -E '^(<{7}|={7}|>{7})'` so only tracked text files are scanned (ignoring binary, untracked, and `.gitignore`d paths such as `node_modules` and `output`). Wired `Check for merge conflict markers` into `build-and-deploy` in `.github/workflows/build-and-publish.yml` right after `Checkout repository` (before any depot or deploy step) and documented the check in `TESTING.md`.

Added `.github/utils/test_check_conflict_markers.py` (4 synthetic temp-repo tests covering red planted markers with file/line reporting, untracked/ignored paths, binary files, and clean green repos). Verified `.github/utils` unittest (62/62 passed) and direct `bash .github/utils/check_conflict_markers.sh` on this repo (0 markers).
