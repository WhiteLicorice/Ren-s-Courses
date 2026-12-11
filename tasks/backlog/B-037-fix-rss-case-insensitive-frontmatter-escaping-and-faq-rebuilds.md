# B-037 — Fix RSS case-insensitive frontmatter, XML escaping, and intraday FAQ rebuilds

**Status:** DONE
**Severity:** Must fix
**Source:** Ponytail audit of 2026-12-11 at commit 04e2d00 (Findings #2, #6, #7, #12)
**Depends on:** —

## Impact

Materials with capitalized YAML keys like `Published:` or `Tags:` are silently dropped from RSS feeds, unescaped tag characters emit invalid XML, mixed-case tags split or overwrite `feed-<tag>.xml`, and intraday FAQ releases wait up to 23 hours for midnight rebuilds.

## Evidence

- `.github/utils/generate_feed.py:153,217-220,226,233,245-247,258,262,278-286`: case-sensitive key lookups, unescaped `title_suffix`, case-sensitive `unique_tags`, and unreachable `pub_date > end` branch.
- `.github/utils/should_build.py:57-83` and `.github/workflows/build-and-publish.yml:107-112`: hourly dispatch only scans `Content/Materials`, missing `Content/FAQs`.

## Expected behavior

RSS generation reads all frontmatter keys case-insensitively, escapes XML titles, deduplicates tag feeds case-insensitively, removes the unreachable branch, and `should_build.py` scans both `Content/Materials` and `Content/FAQs`.

## Acceptance criteria

- Normalize frontmatter keys to lowercase once per file in `generate_feed.py`.
- Escape `title_suffix` with `html.escape` and group `unique_tags` by lowercase.
- Remove unreachable `pub_date > end` branch.
- Add `--faqs-dir` support to `should_build.py` and pass `Content/FAQs` in `build-and-publish.yml`.
- Add Python unit tests covering capitalized keys, XML escaping, mixed-case tags, and intraday FAQ releases.

## Verify

- `python3 -m unittest discover -s .github/utils -p "test_*.py" -v`

## Out of scope

Changing RSS feed URL structure (tracked by `B-031`).

## Started

Not recorded.

## Outcome

Merged `task/B-037` onto `staging` (`653e33f`): normalized frontmatter/tags case-insensitively, escaped RSS XML, removed unreachable `pub_date > end`, and scanned `Content/FAQs` in `should_build.py`. 54/54 Python tests passing.
