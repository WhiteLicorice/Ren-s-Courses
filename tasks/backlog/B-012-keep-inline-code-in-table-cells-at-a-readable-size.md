# B-012 — Keep inline code in table cells at a readable size

**Status:** DONE
**Severity:** Nice to have
**Source:** `audits/impeccable-audit.md` finding 7 (P2).
**Depends on:** —

## Impact

Activity pages compare tokens and keywords in tables. On a phone that code renders at 12.25 px, under the 14 px label floor that the diagram widget already holds.

## Evidence

- `wwwroot/css/site.css:260` sizes inline `.prose code` relative to its parent. A table cell is 14 px, so the code inside it is 12.25 px.
- The orchestrator reproduced this on 2026-11-10 in Chromium at 360 x 740 with touch emulation, against `output/` at commit `c13f018`. `td code` on `/articles/cmsc-124-act3` computed to 12.25 px.

## Expected behavior

Inline code inside a table cell is at least 13 px on a phone and does not make the table wider than before by more than its own scroll box.

## Acceptance criteria

- [x] `td code` computes to 13 px or more at 360 px.
- [x] Paragraph inline code stays at 14 px.
- [x] The generated PDFs do not change. They use a separate pipeline. Confirm it in `PLAYBOOK.md`, section PDF Generation.

## Verify

Measure at 360 x 740, 390 x 844, and 430 x 932 CSS pixels with touch emulation. Block the service worker in the test context.

## Started

Not started.

## Outcome

DONE 2026-11-11. The branch `b-012-table-code-size` was squash merged as `d5d0af2 fix: keep inline code in table cells at a readable size`, pushed `e5d6325..d5d0af2`.

The cascade: prose tables set 0.875em and prose code sets 0.875em again, so a cell's code was 12.25 px. The new rule at `wwwroot/css/site.css:284` sets `font-size: 1em` for code in a table cell, so it inherits the cell's 14 px. Paragraph code keeps its own rule.

Merge review:

- Executor: `exec-b012`, DeepSeek V4.1 Flash in `cmdc`, worktree `SCRATCH/wt-b012`.
- Reviewer: Codex `gpt-6.1-sol` medium, PASS (`review-B-012.md`). Non-blocking: the selector omits the `not-prose` exclusion, and long-token containment is unmeasured.
- Red: Playwright EXIT=1, 3 failed and 2 passed, each `Expected >= 13, Received 12.25` at `table-code.spec.js:92`.
- Green: 5 passed EXIT=0 in Chromium. Measurements at 360x740, 390x844, and 430x932: cell code 14 px, paragraph code 14 px, table client width equal to scroll width and unchanged from red.
- The test is an in-memory article on a synthetic route. No fixture material changed, so no PDF regenerated.
- `PLAYBOOK.md` records that a site stylesheet cannot reach the PDF pipeline, anchored at `PdfGeneratorService.cs:736-742` and the Pandoc template path.
- Master gates on `d5d0af2`: Jest 223, .NET 271 with 0 skipped, Python 14, both fixture builds exit 0 with 0 unavailable, **Playwright 336 passed**. The merged suite also exercised Firefox, which the branch run did not.
- Workflow run `42984556290` green. Both `build-metadata.txt` files read `2026-11-11T08:07:44Z`, later than the 08:07:32Z push.
- The merge resolved a `TESTING.md` count conflict: master's 326 line and the branch's pre-change label both changed, and the merged line reads 336 after the measured run.

Limits:

- Code in a `th` cell is inferred from the selector, not measured.
- A long unbroken token can widen a table. The short-token fixture does not exercise scrolling at all three widths.
- Native phone rendering remains unmeasured by the suite. The style is deterministic.
