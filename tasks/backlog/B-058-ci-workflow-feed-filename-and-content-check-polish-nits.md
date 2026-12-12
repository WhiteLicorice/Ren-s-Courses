# B-058 — CI workflow, feed filename, and content-check script polish nits

**Status:** DONE
**Severity:** Nice to have
**Source:** Wave 5 Ponytail tooling and CI audit on 2026-12-11.
**Depends on:** —

## Impact

Minor defensive improvements remain in workflow rewrite checks, tag feed filenames, and frontmatter BOM handling.

## Evidence

- `.github/workflows/build-and-publish.yml:247,306`: Verify `sed -i` `<base href>` rewrites with `grep -q` so a missed replacement fails the build.
- `.github/utils/generate_feed.py:443-444`: Reject or sanitize path separators (`/` and `\`) and `..` in `tag` before building `feed-{tag}.xml`.
- `.github/utils/check_content.sh:25-33`: Strip an optional leading UTF-8 BOM on line 1 and accept `...` alongside `---` as a valid YAML frontmatter closer.

## Expected behavior

- All three tooling hardening nits are implemented and covered by unit tests.

## Acceptance criteria

- `python3 -B -m unittest discover -s .github/utils -v` passes with 0 failures.

## Outcome

Resolved and verified on the `backlog` branch on 2026-12-11.
