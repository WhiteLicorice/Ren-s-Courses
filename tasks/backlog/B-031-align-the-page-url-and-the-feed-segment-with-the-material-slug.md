# B-031 — Align the page URL and the feed segment with the material slug

**Status:** TODO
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

- [ ] A test reproduces the split for `-lesson-.md` before any change.
- [ ] The page URL, the feed link, the GUID, the PDF name, and the duplicate key agree.
- [ ] A standalone feed run applies the same allowlist as the build, with a test.
- [ ] `PLAYBOOK.md` and `README.md` describe the rule.

## Verify

Run the gates in `TESTING.md`. A production build must report `0 unavailable`.

## Out of scope

- New file names.
- The layout of `Projects`, `Bookings`, `Events`, and `FAQs`.

## Started

Not started.

## Outcome

Not started.
