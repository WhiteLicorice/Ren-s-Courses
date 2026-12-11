# B-054 — Python RSS and CI hardening, and docs and board sync

**Status:** DONE
**Severity:** Should fix
**Source:** Post-B-051 audit on 2026-12-11: harden RSS feed filtering and sorting, PDF generation verification, conflict-marker scanning, CI workflow hygiene, and repository documentation.
**Depends on:** B-051

## Impact

Multi-tag items with one active tag and one inactive tag could leak into inactive RSS feeds, and same-timestamp items lacked a deterministic URL tie-breaker. `check_pdf_generation.py` missed `"Unexpected PDF generation error"` and passed when `docs == 0`. `check_conflict_markers.sh` ignored `git grep` errors, flagged Setext `=======` underlines, missed `diff3` `|||||||` markers, and ran before `Content` checkout in `build-and-publish.yml`. Several docs and board notes also had stale counts, numbering glitches, or prose style drift.

## Evidence

- `.github/utils/generate_feed.py` passed unfiltered `tags` into `feed_course_keys` and sorted only by `-date`.
- `.github/utils/check_pdf_generation.py` checked only `"PDF generation failed."` and accepted `docs == 0`.
- `.github/utils/check_conflict_markers.sh` did not inspect `git grep` exit status > 1, matched arbitrary `={7,}` underlines, and omitted `|{7}`.
- `.github/workflows/build-and-publish.yml` ran conflict-marker checks before `Checkout material depot`, lacked `-B` on Python invocations, left `$REPO_NAME` unquoted, had a double slash in `${{ env.WEBAPP_PATH }}/Components/App.razor`, and scoped `cache-dependency-path` narrowly.
- `.github/utils/requirements.txt` used non-UTF-8/CRLF encoding.
- `tasks/README.md`, `TESTING.md`, `PLAYBOOK.md`, and `README.md` needed count, step-order, and copy updates.

## Expected behavior

- `generate_feed.py` filters tags to active tags before calling `feed_course_keys` and sorts deterministically by `(-x['date'].timestamp(), x['url'])`.
- `check_pdf_generation.py` fails on `"Unexpected PDF generation error"` and when `docs == 0`.
- `check_conflict_markers.sh` fails when `git grep` exits with status > 1, avoids Setext heading false positives, catches `diff3` `|||||||` markers, and checks both `.` and `Content` after depot checkout in `build-and-publish.yml`.
- CI workflows use `python -B`, quoted `"$REPO_NAME"`, clean `Components/App.razor` path, `'**/*.csproj'` cache dependency path, and UTF-8 LF `requirements.txt`.
- Docs and board records are synced and free of prose em/en dashes and prose semicolons.

## Acceptance criteria

- [x] `.github/utils/generate_feed.py`, `check_pdf_generation.py`, `check_conflict_markers.sh`, and their unit test suites updated and passing.
- [x] `.github/workflows/build-and-publish.yml`, `ci-verify.yml`, and `.github/utils/requirements.txt` updated.
- [x] `B-052`, `B-053`, and `B-054` recorded as `DONE` on `tasks/README.md`, and stale line 163 `BLOCKED` prose fixed.
- [x] `TESTING.md`, `PLAYBOOK.md`, and `README.md` synced cleanly.

## Verify

Run `python3 -B -m unittest discover -s .github/utils -p "test_*.py"`, `python3 -B tasks/validate_board.py`, `python3 -B -m unittest discover -s tasks -p "test_*.py"`, `env -u BASH_ENV bash .github/utils/check_conflict_markers.sh`, and `npm test -- --no-coverage --ci`.

## Out of scope

- Changing live deployment branch targets or fastcron schedules.

## Started

Base commit: `b7f9863` on `staging` (`Ren-s-Courses`).

## Outcome

- Hardened `.github/utils/generate_feed.py`, `.github/utils/check_pdf_generation.py`, and `.github/utils/check_conflict_markers.sh` with multi-root scanning and 9 new unit tests (83 Python utility tests total, all passing).
- Cleaned up `.github/workflows/build-and-publish.yml`, `.github/workflows/ci-verify.yml`, and `.github/utils/requirements.txt`.
- Synced `tasks/README.md`, `TESTING.md`, `PLAYBOOK.md`, and `README.md`, and passed all Python, board, conflict-marker, and Jest gates.
