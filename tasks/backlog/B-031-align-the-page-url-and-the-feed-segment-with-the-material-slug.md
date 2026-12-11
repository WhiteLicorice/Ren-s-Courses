# B-031 — Align the page URL and the feed segment with the material slug

**Status:** DONE
**Severity:** Should fix
**Source:** Codex review round 4 of B-019, 2026-11-11
**Depends on:** —

## Impact

A material file name that starts or ends with a hyphen gets two names. The page URL and the feed link keep the raw segment. The PDF name and the duplicate key use the trimmed slug. The build accepts the name, so nothing warns. A reader who copies a feed link and a reader who downloads the PDF see different names for one material.

## Evidence

Confirmed 2026-11-11 at `master` `11d2738` and generator `400b90b`:

- `Services/MaterialLayout.cs:105` sets `post.Url` from `ParsedUrlSlug`, the raw last segment.
- `.github/utils/generate_feed.py:107` (`article_slug`) returns the raw last segment. The feed forms the article link at line 250 and the GUID at line 138 from it.
- `PdfGeneratorService.MaterialSlugFor` trims edge hyphens. `Services/MaterialLayout.cs:43-44` uses it for the duplicate key, and `PdfGeneratorService.cs:395` uses it for the PDF name.
- So `-lesson-.md` publishes at `articles/-lesson-`, its feed item links to `articles/-lesson-`, and its PDF is `lesson.<hash>.pdf`.
- Confirmed: a standalone feed run does not enforce the allowlist. `generate_feed.py` holds no slug check.

## Expected behavior

One name per material on every surface: page URL, feed link, GUID, PDF name, and duplicate key. Record the chosen rule and its reason in `PLAYBOOK.md`.

## Acceptance criteria

- [x] A test reproduces the split for `-lesson-.md` before any change.
- [x] The page URL, the feed link, the GUID, the PDF name, and the duplicate key agree.
- [x] A standalone feed run applies the same allowlist as the build, with a test.
- [x] `PLAYBOOK.md` and `README.md` describe the rule.

## Verify

Run the gates in `TESTING.md`. A production build must report `0 unavailable`.

## Out of scope

- New file names.
- The layout of `Projects`, `Bookings`, `Events`, and `FAQs`.

## Started

2026-12-11 on branch `lane/b-031`.

## Outcome

Completed 2026-12-11 on branch `lane/b-031`.

- **Red tests before implementation:**
  - `.NET` (`dotnet test --filter FullyQualifiedName~MaterialLayout`): 7 failures out of 59 tests (`UrlSlugProblem_RejectsUnsafeSlugs` for `lesson-` and `lesson_`, `ValidateUniqueSlugs_RejectsEdgeHyphens` for `-lesson-.md`, `-lesson.md`, `lesson-.md`, and `course/-lesson-/index.md`, and `MaterialLayoutIntegrationTests.EdgeHyphenMaterial_IsRejectedBeforeSurfacesCanSplit` for `-lesson-.md`), confirming `-lesson-.md` passed validation before any change.
  - `Python` (`unittest discover -s .github/utils -p test_generate_feed.py`): 7 failures and 1 error out of 33 tests (`test_standalone_feed_rejects_disallowed_slugs` for `-lesson-.md`, `-lesson.md`, `lesson-.md`, `fixture-course-a/-lesson-/index.md`, `lesson.html.md`, and `lesson .md`, `test_standalone_feed_rejects_duplicate_slugs_case_insensitively`, and missing `url_slug_problem`), confirming standalone feed runs enforced no slug allowlist or duplicate check.
- **Canonical rule implemented:**
  - `Services/MaterialLayout.cs`: `RawPathSlug` now reads `PdfGeneratorService.MaterialRouteUrlFor` (raw last segment after stripping one trailing `/index`, without trimming edge hyphens), and `AllowedSlug` is tightened to `^[A-Za-z0-9](?:[A-Za-z0-9_-]*[A-Za-z0-9])?\z`. Because edge hyphens are rejected on the raw segment before normalization, `MaterialRouteUrlFor` and `MaterialSlugFor` always produce the same value, so the page URL, feed link, GUID, PDF name, PDF manifest key, and duplicate key agree for every accepted material.
  - `.github/utils/generate_feed.py`: Added `ALLOWED_SLUG`, `url_slug_problem`, and `validate_unique_slugs`, called in `generate_feed()` before scanning posts so standalone feed runs enforce the exact same allowlist and case-insensitive duplicate check as the C# build.
  - `PLAYBOOK.md` and `README.md`: Documented the canonical slug rule and why rejecting edge hyphens on the raw segment won over trimming `post.Url`.
- **Verification gates:**
  - `.NET 9` Release compile + `dotnet test`: 393 passed, 0 failed, 6 skipped (`MaterialDepotFact` when `Content/Materials` is absent in the isolated worktree).
  - `Python` unittest (`discover -s .github/utils -p "test_*.py"`): 86 passed, 0 failed.
  - Conflict marker check: `git diff --check` passed (exit 0) and `.github/utils/test_check_conflict_markers.py` passed inside the Python unittest suite.
  - `python3 -B tasks/validate_board.py`: reports only `Task B-031 status differs.` because `tasks/README.md` is intentionally left untouched for the orchestrator merge.
