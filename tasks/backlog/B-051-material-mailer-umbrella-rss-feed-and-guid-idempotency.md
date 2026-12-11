# B-051 — Material Mailer umbrella RSS feed and GUID idempotency

**Status:** DONE
**Severity:** Should fix
**Source:** The owner, 2026-12-11: guarantee Material Mailer cache idempotency with invariant article GUIDs and emit both umbrella and component RSS feeds.
**Depends on:** B-049

## Impact

When `generate_feed.py` emitted only component-scoped feeds (`feed-cmsc-124-lec.xml`, `feed-cmsc-124-lab.xml`, `feed-cmsc-131-lab.xml`), existing subscribers and Material Mailer jobs pointing at bare course feeds (`feed-cmsc-124.xml`, `feed-cmsc-131.xml`) lost their umbrella feeds. Any drift in `<guid>` format after adding `type:` would also cause duplicate email notifications.

## Evidence

- `.github/utils/generate_feed.py` grouped tag feeds exclusively by `effective_course_keys(tags, raw_type)`, omitting umbrella base-course feeds such as `feed-cmsc-124.xml` and `feed-cmsc-131.xml` whenever `type:` was set.
- `.github/utils/test_generate_feed.py` had no regression test proving byte-for-byte `<guid>` invariance before and after adding `type:`, nor that sibling `Content/Courses/*.md` files are excluded from RSS output.

## Expected behavior

- `<guid>` stays strictly `https://renscourses.netlify.app/articles/{slug}` and never incorporates `type:`.
- `.github/utils/generate_feed.py` emits both umbrella base-course feeds (`feed-cmsc-124.xml`, `feed-cmsc-131.xml`, containing all active items under that base course) and component feeds (`feed-cmsc-124-lec.xml`, `feed-cmsc-124-lab.xml`, `feed-cmsc-131-lab.xml`). Inactive components such as `cmsc-131-lec` remain excluded from every feed.
- `CONTENT_DIR` remains strictly `Content/Materials` so `Content/Courses/*.md` metadata files are never scanned into any RSS feed.

## Acceptance criteria

- [x] `.github/utils/generate_feed.py` adds `feed_course_keys` to emit both umbrella and component RSS feeds while preserving `{BASE_URL}/articles/{slug}` `<guid>` values and `CONTENT_DIR = "Content/Materials"`.
- [x] `.github/utils/test_generate_feed.py` covers GUID byte-for-byte invariance across `type:` addition, umbrella and component feed partitioning, and exclusion of sibling `Content/Courses/*.md` files.
- [x] Dry-run against `RensMaterialDepot/Materials` generates `feed.xml`, `feed-cmsc-124.xml`, `feed-cmsc-124-lec.xml`, `feed-cmsc-124-lab.xml`, `feed-cmsc-131.xml`, and `feed-cmsc-131-lab.xml`, excludes `feed-cmsc-131-lec.xml`, and keeps identical `<guid>` URLs.
- [x] All Python, board, conflict-marker, and Jest gates pass.

## Verify

Run `python3 -B -m unittest discover -s .github/utils -p "test_*.py"`, `python3 -B tasks/validate_board.py`, `python3 -B -m unittest discover -s tasks -p "test_*.py"`, `env -u BASH_ENV bash .github/utils/check_conflict_markers.sh`, `npm test -- --no-coverage --ci`, and a `generate_feed.py` dry-run against `RensMaterialDepot/Materials`.

## Out of scope

- Changing Material Mailer external subscription URLs or cache storage format.
- Adding RSS feeds for non-material content types (`Courses/`, `FAQs/`, `Bookings/`, `Events/`).

## Started

Base commit: `43d1963` on `staging` (`Ren-s-Courses`).

## Outcome

- Updated `.github/utils/generate_feed.py` with `feed_course_keys(tags, raw_type)` so every active typed material publishes to both its component feed and its umbrella base-course feed while keeping `<guid>` invariant at `https://renscourses.netlify.app/articles/{slug}` and `CONTENT_DIR = "Content/Materials"`.
- Added unit tests in `.github/utils/test_generate_feed.py` proving GUID invariance before and after adding `type:`, umbrella/component feed partitioning, and exclusion of sibling `Courses/*.md` files.
- Verified dry-run against `RensMaterialDepot/Materials` (`ACTIVE_COURSES="cmsc-124-lec,cmsc-124-lab,cmsc-131-lab"`): `feed.xml` (36 items), `feed-cmsc-124.xml` (26 items), `feed-cmsc-124-lec.xml` (19 items), `feed-cmsc-124-lab.xml` (7 items), `feed-cmsc-131.xml` (10 items), `feed-cmsc-131-lab.xml` (10 items), and `feed-cmsc-131-lec.xml` excluded.
- Updated `PLAYBOOK.md` `Static Generation` notes for `Content/Courses/*.md`, umbrella course filtering, and umbrella RSS feed idempotency.
