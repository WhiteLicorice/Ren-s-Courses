# B-021 — Remove the favicon placeholders from the content media folders

**Status:** DONE
**Severity:** Nice to have
**Source:** The owner, 2026-11-11: "Move favicon to where it's supposed to be."
**Depends on:** —

## Impact

Two copies of the site favicon sit in content media folders. They are site files, not course media. They must leave `Content` before B-017 copies it, so that the private depot never receives them. This ticket works in RensCourses, on the files that Git still tracks there.

## Evidence

Read at RensCourses commit `c13f018` on 2026-11-11.

- `sha1sum` gave `d590c75c0525476f5e23e7c81a9d40e5a06021ea` for all three files: `wwwroot/favicon-16x16.png`, `Content/Materials/media/favicon-16x16.png`, and `Content/Projects/media/favicon-16x16.png`. They are byte-identical.
- `Components/App.razor:13-16` links the favicon from the site root, which `wwwroot` serves. The correct file is already in its place.
- Commit `0d04ebc` ("ux: favico") added the `wwwroot` copy. Commit `c68fa56` ("debt: refactor pathing and urls to be better") added the two `Content` copies.
- A search of `*.cs`, `*.razor`, `*.js`, `*.json`, and `Content/**/*.md` found no reference to either `Content` copy.
- The copies reach the deployed site today. `output/Content/Materials/media/favicon-16x16.png` exists in the last local build.
- Inferred, not confirmed: the copies exist to keep the two `media` folders in Git, because Git does not track an empty folder. BlazorStatic's default media folder is `media`, per `BlazorStatic.xml:206-211`. Nobody confirmed whether BlazorStatic fails when that folder is absent.

## Reading of the request

The owner confirmed on 2026-11-11 that the favicon in `Content` is the file in question. Its correct place is `wwwroot`, and an identical copy is already there. So "move" means: delete the two copies under `Content` in RensCourses. No new file is necessary. If the owner meant another place, correct this ticket before the work starts.

## Expected behavior

`Content` holds no `favicon-16x16.png`. The site favicon still loads. A build with no `Projects/media` folder succeeds. `Materials/media` keeps its one real image until B-020 moves it.

## Acceptance criteria

- [x] First, with both copies deleted locally and the empty `Projects/media` folder removed, run a production build. Record whether it fails. This is the red step.
- [x] If the build fails on the absent folder, fix it in `Program.cs`. `MediaFolderRelativeToContentPath` accepts null for a collection with no media folder. Add a test. Do not add a new placeholder file.
- [x] `git ls-files Content` shows no `favicon` file.
- [x] `output/favicon-16x16.png` exists, and `output/Content` holds no `favicon` file.
- [x] The offline bundle validation passes. See `README.md:244`.
- [x] The page for `cmsc-124-lab0` still shows its image.

## Verify

Run a production build and the gates in `TESTING.md`. Load the built site and confirm the favicon request returns the file. Stop before the commit, and get the owner's yes. The rollback is `git revert` of that commit.

## Out of scope

Any change to the icons in `wwwroot` or to `site.webmanifest`.

## Started

2026-11-11 08:26. DeepSeek V4.1 Flash executor in `cmdc`, orchestrated by Claude. Base commit `c13f018`, clean tree. The executor records the gate baseline in its report.

## Outcome

2026-11-11 10:34. Commit `7b1f481` "chore: remove the duplicate content favicons" is on `master` and pushed to `origin/master` (fast-forward from `c13f018`). No `Program.cs` change and no placeholder was needed.

Merge review, Codex `gpt-6.1-sol` medium, second review, `VERDICT: PASS`:

- The commit removes two byte-identical `Content` favicon copies. The root favicon is unchanged.
- The production build at `7b1f481` exits 0 with both favicons and `Content/Projects/media` absent.
- Final gates: Jest 243, .NET 217, Python 11, Playwright 316, each with exit 0. The saved browser report agrees.
- No tracked file reads a deleted path.

The first review failed the evidence, not the code: the saved Playwright report came from a failed earlier run. The executor ran the gates again and saved the outputs.

Limits:

- The end-to-end gate did not exercise PDF generation. The Tectonic host returned HTTP 429, and the fixture PDF was a copy from another worktree at commit `5d04739`. The ticket changes no PDF input. The orchestrator accepted this.
- The production build in the red step reported `34 unavailable` PDFs for the same host reason. See B-025.
- CI ran locally only.
- Not confirmed: rendered pixels of the lab 0 image, and an installed production PWA. Only the owner can check those on a device.
