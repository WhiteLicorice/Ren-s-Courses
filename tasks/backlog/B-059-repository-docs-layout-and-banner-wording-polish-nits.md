# B-059 — Repository documentation layout and banner wording polish nits

**Status:** DONE
**Severity:** Nice to have
**Source:** Wave 5 Impeccable docs and copy audit on 2026-12-11.
**Depends on:** —

## Impact

Two minor documentation omissions remain in `README.md` and `PLAYBOOK.md`.

## Evidence

- `README.md:57-72`: Repository layout block omits `tasks/` and `output-e2e-relative/`.
- `PLAYBOOK.md:284`: Clarify that the self-hosted `js/keepandroidopen-banner.js` script loads only when `navigator.onLine` and does not block snapshot installation.

## Expected behavior

- `README.md` lists `tasks/` and `output-e2e-relative/` in the repository layout.
- `PLAYBOOK.md:284` clarifies that `keepandroidopen-banner.js` is self-hosted.

## Acceptance criteria

- Updated docs contain zero em/en dashes and zero prose semicolons.

## Outcome

Resolved and verified on the `backlog` branch on 2026-12-11.
