# B-074 — Wave 8 task board metadata consistency nit for B-067 through B-070

**Status:** DONE
**Severity:** Nice to have
**Source:** Wave 8 Ponytail tooling and task board audit on 2026-12-11.
**Depends on:** —

## Impact

Tickets `B-067` through `B-070` omit the `**Source:**` metadata field and set `**Severity:** Future-deferred non-MVP` instead of `**Severity:** Nice to have` documented in `tasks/README.md:71-74`.

## Evidence

- `tasks/backlog/B-067-wave-7-csharp-launchsettings-and-test-namespace-nits.md:3-5`
- `tasks/backlog/B-068-wave-7-null-razor-comment-polish-nit.md:3-5`
- `tasks/backlog/B-069-wave-7-e2e-and-showcase-empty-state-nits.md:3-5`
- `tasks/backlog/B-070-wave-7-rensmarkdowntemplates-helper-cache-and-hash-nits.md:3-5`

## Why this does not block the current wave

`tasks/validate_board.py` passes all 70 records without errors.

## Expected behavior

- Update `B-067` through `B-070` to use `**Severity:** Nice to have` and include `**Source:** Wave 7 Ponytail audit on 2026-12-11.`.

## Promotion condition

Promote during the next task-board maintenance pass.

## Acceptance criteria

- `python3 tasks/validate_board.py` and `python3 -m unittest tasks/test_validate_board.py` pass with 0 failures.

## Outcome

Resolved and verified on the `backlog` branch on 2026-12-11.
