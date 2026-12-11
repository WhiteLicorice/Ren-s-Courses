# B-019 — Read materials and media from course and material folders

**Status:** DONE
**Severity:** Should fix
**Source:** The owner, 2026-11-11: "ensure that Content/../<name-of-module>/media/**.<img> files are correctly parsed, and refactor to use this new organizational schema."
**Depends on:** —

## Impact

The owner chose this layout for `Content/Materials` on 2026-11-11:

```
Content/Materials/
  cmsc-124/
    lab0/
      cmsc-124-lab0.md
      media/
        figure-1.png
```

It beat a folder per material directly under `Materials`, and it beat a flat file with a media folder beside it. It matches `D:\Courses\RensMaterials`, where `CMSC 124/Laboratory/lab0/media/` already exists.

Today every material is a flat file in `Content/Materials`, and all images share `Content/Materials/media`. This ticket makes the code read the new layout. It moves no real material. B-020 does that. The code must read both layouts until B-020 is done, so the two tickets can ship apart.

## Evidence

Read at commit `c13f018` and submodule pin `2d2b29e` on 2026-11-11.

- Confirmed defect for the new layout: `.github/utils/generate_feed.py:191` globs `Content/Materials/*.md` without recursion. A nested material leaves every RSS feed.
- Confirmed: `generate_feed.py:240-242` builds the link as `articles/<file name without extension>`.
- Confirmed: `Dependencies/RensMarkdownTemplates/src/RensMarkdownTemplates/Services/PdfGeneratorService.cs:802-804` derives the route and the slug from the path relative to the materials folder. `cmsc-124/lab0/cmsc-124-lab0.md` gets a different slug from `cmsc-124-lab0.md`. The PDF name and the page that links it can then disagree.
- Confirmed: the same file, lines 736-742, resolves a relative image against the folder of the Markdown file first. `media/figure-1.png` beside the file resolves for the PDF.
- Confirmed: `Program.cs:323` sets the material URL prefix to `articles`. `Program.cs:48-54` registers the materials with BlazorStatic and sets no media option.
- Confirmed: the current build writes images to `output/Content/Materials/media/`.
- Inferred, not confirmed: BlazorStatic 1.0.0-beta.17 finds a nested Markdown file, keeps a usable URL for it, and copies a media folder that sits beside it. Its XML documentation at `BlazorStatic.xml:478-481` describes per-file media folders. `Content/Projects` is nested already, but its pages are disabled, so it proves discovery only.
- Confirmed: `tests/Ren.Courses.Tests/DiagramContentHygieneTests.cs:36` already scans with `SearchOption.AllDirectories`.
- Confirmed: `tests/fixtures/site/Content/Materials` holds two flat fixtures and no image.
- Confirmed: one image reference exists in real content, at `Content/Materials/cmsc-124-lab0.md:1045`.
- `README.md:244` says that the offline worker validates every media file before it activates.

## Expected behavior

For a material at `Materials/<course>/<material>/<name>.md` with an image at `media/<file>` beside it:

1. The page URL is `articles/<name>`, the same URL that the flat file had. Old links and old feed items stay valid.
2. The page shows the image under both base paths, `/` for Netlify and `/Ren-s-Courses/` for GitHub Pages.
3. The generated PDF embeds the image, and the page's Download action opens that PDF.
4. The RSS feed lists the material with the link `articles/<name>`.
5. The offline bundle lists the image, and the worker validation passes.
6. A flat material keeps working exactly as before.

When two materials in different folders share a file name, the build fails with a message that names both paths. Two pages must never share one URL without a report.

## Acceptance criteria

- [x] The fixture site gains one nested material with one image. It keeps the two flat fixtures.
- [x] A failing test exists first for each numbered behavior above that the current code does not meet. Record the red output.
- [x] `generate_feed.py` finds nested materials, with a test.
- [x] The Playwright suite loads the nested fixture page and asserts that the image has a natural width above zero.
- [x] A test asserts that the nested fixture's PDF exists under the name that its page links.
- [x] A test covers the duplicate file name failure.
- [x] If the generator needs a change, the change lands in `RensMarkdownTemplates` first, with its own tests. This repository never copies generator code. See `PLAYBOOK.md:109`.
- [x] `PLAYBOOK.md`, `README.md`, and `TESTING.md` describe the layout and any trap that the work found.

## Verify

Run every gate in `TESTING.md`, including `npm run build:e2e-site` and `npm run test:e2e`. Then run one production build with the real depot content in `Content`. Compare the page count, the PDF count, and the feed item count with the baseline in `Started`. They must be equal, because no real material moved.

## Out of scope

- The move of real materials. B-020 does that.
- The layout of `Projects`, `Bookings`, `Events`, and `FAQs`.
- Image formats beyond what the browser and the PDF pipeline already accept. Name any format that fails, and file a ticket.

## Started

2026-11-11 08:26. DeepSeek V4.1 Flash executor in `cmdc`, orchestrated by Claude. Base commit `c13f018`, clean tree. The executor records the gate baseline in its report.

## Outcome

DONE 2026-11-11. Branch `b-019-nested-materials` squashed onto `master` as `11d2738 feat: read nested materials and their media`, pushed to `origin/master`. The generator change is `400b90b refactor: share the material slug rule` on `RensMarkdownTemplates` `master`, pushed 2026-11-11 13:58. The site pins `400b90b`.

Merge review:

- Executor: `exec-b019`, DeepSeek V4.1 Flash in `cmdc`, worktree `SCRATCH/wt-b019`.
- Reviewer: Codex `gpt-6.1-sol` medium. Round 1 FAIL (F1 case-sensitive duplicate check, F2 double `/index` removal, F3 relative-media runtime gap, F5 document claims). Round 2 FAIL (R2-1 `one/lesson.md` beside `two/lesson .md`). Round 3 FAIL (R3-1 depot-dependent test, R3-2 `lesson.html.md` collision, R3-3 one long sentence). Round 4 PASS at `dd480be` (`review-B-019-r4.md`).
- The orchestrator verified the two commits after the PASS: `2e2c666` (the allowlist ends with `\z`, test first) and `bca25b6` (documents). No round 5 by the orchestrator's ruling.
- One document correction was required at integration: `2d420d5` states that only the PDF name and the duplicate key trim edge hyphens.
- Gates on `master` `11d2738`, each one at a time: Jest 12 suites and 223 passed, .NET 271 passed 0 skipped, Python 14 passed, both fixture builds exit 0 with `0 unavailable`, Playwright 318 passed. Evidence in `SCRATCH/evidence-B-019/master-*.log`.
- The first full-suite run failed 12 tests in `relative-materials.spec.js` because the relative fixture build was missing. `TESTING.md:127-131` requires both builds. The re-run passed 318.
- Workflow run `42971145473` succeeded. Both `build-metadata.txt` files read `2026-11-11T06:15:33Z`, later than the 06:15:24Z push.

Limits:

- **The material slug allowlist was the orchestrator's decision, not the owner's.** A slug must match `^[A-Za-z0-9][A-Za-z0-9_-]*\z` after the generator's normalization. It restricts future material file names to ASCII letters, digits, underscore, and hyphen, with a letter or digit first. `-lesson-.md` passes.
- **The page URL and the feed link keep the raw segment.** For `-lesson-.md` they read `articles/-lesson-`, while the PDF name and the duplicate key read `lesson`. B-031 records it.
- A standalone feed run does not enforce the allowlist. B-031 records it.
- The relative-fixture proof uses a Node static server that rewrites `<base>`. It does not prove Netlify or GitHub Pages behavior.
- Hosted CI ran the JS, .NET, and Python gates. The Playwright suite ran locally only.
