# B-034 — Fail the build on conflict markers in tracked files

**Status:** TODO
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

- [ ] A check first: plant a marker in a tracked file and watch the new step fail. Record the red run.
- [ ] The step scans tracked text files, not `node_modules`, `output`, or other ignored paths.
- [ ] The step runs before the deploy steps in the workflow.
- [ ] `TESTING.md` records the check and its command.

## Verify

Run the check locally on a planted marker, then on a clean tree. Read one workflow run log that shows the step.

## Out of scope

- Marker detection in the build output.
- The merge procedure itself.

## Started

Not started.

## Outcome

Not started.
