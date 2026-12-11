# B-064 — Wave 6 gitignore unreachable vscode negation rules nit

**Status:** DONE
**Severity:** Nice to have
**Source:** Wave 6 Ponytail tooling and CI audit on 2026-12-11.
**Depends on:** —

## Impact

`.gitignore` excludes `.vscode/` early in the file, making later negation rules for `.vscode/*.json` unreachable.

## Evidence

- `.gitignore:33` ignores `.vscode/`.
- `.gitignore:432-436` defines `.vscode/*` followed by `!.vscode/settings.json`, `!.vscode/tasks.json`, `!.vscode/launch.json`, and `!.vscode/extensions.json`.

## Expected behavior

- Either remove `.vscode/` on line 33 so shared VS Code config files remain trackable, or remove lines 432 to 436 if `.vscode/` is intentionally ignored in full.

## Acceptance criteria

- `.gitignore` has no contradictory `.vscode` rules and `git status` remains clean.

## Outcome

Resolved and verified on the `backlog` branch on 2026-12-11.
