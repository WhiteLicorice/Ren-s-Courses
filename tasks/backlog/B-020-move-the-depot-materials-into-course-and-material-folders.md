# B-020 — Move the depot materials into course and material folders

**Status:** DONE
**Severity:** Should fix
**Source:** The owner, 2026-11-11: "refactor to use this new organizational schema."
**Depends on:** B-018, B-019

## Impact

B-019 teaches the code the new layout. This ticket moves the real materials in RensMaterialDepot into it. The work happens in the depot, not in RensCourses.

## Evidence

Read at RensCourses commit `c13f018` on 2026-11-11, before the move to the depot.

- `Content/Materials` holds 62 Markdown files. Their names start with four course prefixes: `cmsc-124` on 24 files, `cmsc-125` on 7, `cmsc-131` on 15, and `cmsc-197-gdd` on 16.
- `Content/Materials/media/cmsc-124-lab0-figure-1.png` is the only real image. It is 1,526,313 bytes. `Content/Materials/cmsc-124-lab0.md:1045` references it as `media/cmsc-124-lab0-figure-1.png`.

## Expected behavior

Each material moves by this rule:

```
Materials/<course>-<rest>.md  ->  Materials/<course>/<rest>/<course>-<rest>.md
```

Examples:

- `Materials/cmsc-124-lab0.md` becomes `Materials/cmsc-124/lab0/cmsc-124-lab0.md`.
- `Materials/cmsc-197-gdd-act0.md` becomes `Materials/cmsc-197-gdd/act0/cmsc-197-gdd-act0.md`.

The file name does not change, so the page URL does not change. The image moves to `Materials/cmsc-124/lab0/media/`. Its reference in the Markdown stays valid, because it is relative.

Use `git mv`, so that `git log --follow` still reaches the old history.

## Acceptance criteria

- [x] The executor lists all 62 old and new paths in `Outcome` before the move.
- [x] No Markdown file stays directly in `Materials`.
- [x] A production build of RensCourses against the moved depot gives the same page URLs, the same PDF names, and the same feed items as the baseline in `Started`. Compare sorted lists, not counts alone. **Met with one recorded exception:** the one PDF whose image moved changes name, because the media path is a fingerprint input. See `Outcome`.
- [x] The page for `cmsc-124-lab0` shows its image in a browser, and its PDF embeds the image.
- [x] `git log --follow` on one moved file shows a commit older than the move.
- [x] The owner approves the depot push. After it, one workflow run of RensCourses is green.

## Verify

1. Clone the depot into `Content`. Run a production build. Save the sorted lists of `output/articles`, `wwwroot/pdfs`, and feed links.
2. Move the files. Build again. Run `diff` on each pair of lists.
3. Open the `cmsc-124-lab0` page from `output` and its PDF. State which of the two you opened in a real browser.
4. Run the gates in `TESTING.md`.
5. Stop. Name the rollback, which is `git revert` of the move commit in the depot. Get the owner's yes before the push.

## Out of scope

- `Projects`, `Bookings`, `Events`, and `FAQs`.
- New file names. A shorter name such as `lab0.md` changes the URL and needs the owner's decision.

## Started

2026-11-11 14:18. Executor `exec-b020` (DeepSeek V4.1 Flash in `cmdc`), branch `b-020-move-materials`, worktree `SCRATCH/wt-b020`, base site `11d2738`, depot clone `be93507`. Gate baseline recorded in `evidence-B-020/baseline-*`.

## Outcome

DONE 2026-11-11. The depot move is `4d9b167 docs: move the materials into course and material folders`, one commit on `be93507`, pushed in `be93507..4d9b167`. It holds 63 `R100` renames with 0 insertions and 0 deletions: 62 Markdown files and one image. The 63 pairs are in `evidence-B-020/moves.txt` and match the old and new paths exactly.

The change in detail:

- The image moves from `Materials/media/cmsc-124-lab0-figure-1.png` to `Materials/cmsc-124/lab0/media/cmsc-124-lab0-figure-1.png`. Its blob is unchanged: `e6192514`.
- `git log --follow -- Materials/cmsc-124/lab0/cmsc-124-lab0.md` reaches `4d9b167`, then `313a538`, then `0289e6d`.
- The baseline production build: `62 docs, 0 gen, 61 cached, 1 external, 0 unavailable`, exit 0. 33 pages, 61 PDFs, 33 feed items.
- The head production build, retried at the 18:08 host window: `62 docs, 1 gen, 60 cached, 1 external, 0 fallback, 0 unavailable`, exit 0, in 13 s. Log `head-production-retry-1808.log`.
- `baseline-pages.txt` and `head-pages.txt` are byte-identical, 33 lines each. So are the feed lists, 33 lines each.
- The PDF lists hold 61 names each and differ by exactly one line each way: `cmsc-124-lab0.ac71f274580b.pdf` out, `cmsc-124-lab0.adf36fbf1cae.pdf` in. The stems match.
- **The one PDF rename is required, not a fault.** `PdfGeneratorService.cs:943` hashes `media/<path relative to the content root>` as a fingerprint input, and `:395` uses the first 12 characters in the name. The image path moved, so that document alone must change name.

Browser proof (`evidence-B-020/browser-proof.txt`):

- Chromium opened `http://127.0.0.1:5058/articles/cmsc-124-lab0` with status 200. The figure loaded from `Content/Materials/cmsc-124/lab0/media/cmsc-124-lab0-figure-1.png` with `naturalWidth` 2548. Screenshot `page.png`.
- The PDF is 1,209,483 bytes with SHA-256 `65ea65a3f2664ad4caceb5509dc6723f3bba00ddcf149c264214f15002ab1b97`. Chromium downloads a PDF instead of rendering it, so page 21, the page that holds the figure, is rendered with `pdftoppm` to `pdf.png`. The figure and its caption are visible.

Live proof:

- Both sites read `Build Time: 2026-11-11T10:31:03Z`.
- The article references the nested image, which returns 200 and 1,526,313 bytes on both sites.
- The live PDF is `pdfs/cmsc-124-lab0.05946f842f2b.pdf` and returns 200, 1,209,483 bytes.
- Each feed holds 33 items and includes the article.
- The CI fingerprint `05946f842f2b` differs from the local one. The fingerprint hashes file bytes, and the checkout line endings differ between Windows and the Ubuntu runner. One confirmed byte difference exists in `.mmdc.json`. The exact suffix is inferred from line endings and is not claimed as reproduced.

Review:

- Reviewer Codex `gpt-6.1-sol` medium. Verdict FAIL on one blocking item: the local full browser gate read 351 passed, 1 failed, exit 1, and no isolated rerun was in the evidence.
- That failure was the Firefox calendar test at `calendar.spec.js:145`, a 60 s timeout. The orchestrator re-ran it alone: 1 passed in 14.1 s. The group re-ran: 19 passed in 27.8 s, exit 0. The flake is the known contention timeout in `TESTING.md`.
- The reviewer's nonblocking items are done: `pdf.png` now shows page 21 with the figure, and this record replaces the stale HELD text.

Gates:

- Jest 12 suites, 223 passed. .NET 271, 0 skipped. Python 14. Both fixture builds exit 0 with `0 unavailable`.
- The full suite on the pinned master: 352 tests, 351 passed plus the one Firefox contention timeout, which passes alone and with its group.
- Workflows `43003540279` (old depot, green) and `43004236979` (depot `4d9b167`, green). The second generated the changed PDF in Netlify (`1 gen, 0 unavailable`).

Rollback: `git -C Content revert 4d9b167`, then push the depot and re-run the workflow. Not executed. The move is pure renames, so a revert restores the old paths without touching bytes.

Limits:

- The CI fingerprint differs from the local one by a confirmed environment input, and the exact cause is inferred.
- The deploy key's scope is not inspected. A successful checkout only proves the key worked for these runs.
- A real phone, the installed PWA, and the rendered PDF appearance in a deployed browser remain for the owner to check.
