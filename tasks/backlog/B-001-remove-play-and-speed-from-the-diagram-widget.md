# B-001 — Remove Play and Speed from the diagram widget

**Status:** DONE
**Severity:** Must fix (owner request)
**Source:** Owner, 2026-11-10: "deprecate the Play and Speed features on Mermaid diagrams, since no one uses them". Scope from `audits/ponytail-audit.md` findings 1 to 9 and `audits/impeccable-audit.md` findings 13, 15, and 17.
**Depends on:** B-010

## Impact

The interactive Mermaid diagram widget has a Play button and a Speed control. The owner decided to remove both. Previous, Next, and the step counter stay. The removal deletes about 1,490 lines across code, tests, and documents (an estimate from the audit, not a measured diff).

History: commit `aadea76` added playback pacing and commit `f595f1b` added Speed on 2026-09-11. The decision to remove them is the owner's. Do not reopen it.

The owner ruled on 2026-11-10 that B-010 ships first. This ticket changes the script bytes, so it makes every returning phone update its offline snapshot. With B-010 in place, that update fetches only the changed files and not the whole snapshot.

## Evidence

Confirmed by the orchestrator with grep and file reads at `c13f018`:

- Markup: `Components/InteractiveDiagram.razor:28-36` renders the Speed label, the select, and the Play button.
- Script: `wwwroot/js/interactive-diagrams.js:5-64` holds the `PLAY_*` constants and the speed functions. Lines `1012-1021` hold `populateSpeedSelect`. Lines `1023-1313` hold the playback session machine. Lines `1338-1340`, `1353-1354`, `1363-1371`, `1391-1392`, and `1440` wire it.
- Playback is the only reader of `atRightEdge` (`:774`), `createMotionQuery` (`:429`), `state.motionQuery`, and `commandedScrollLeft` (`:767`, `:1324`, `:1383`).
- `wwwroot/css/site.css:490-494` styles `.diagram-controls select:disabled`. No select remains after the removal.
- Fixture mirror: `tests/fixtures/diagram-fixtures.js:379-380`.
- Hidden coupling: `tests/Ren.Courses.Tests/BlogPageTests.cs:283` asserts exactly 3 buttons. Line `455` asserts `data-diagram-speed`.
- Jest: `wwwroot/js/__tests__/interactive-diagrams.test.js:552-1266` holds the speed and playback cases. The audit counts 34. The orchestrator's grep counts 33 in that range. Count again before you record a new baseline.
- Playwright: `tests/e2e/interactive-diagrams.spec.js:89-153` (pacing constants and helpers), `288-294` (the Play block in the height test), and `297-527` (nine playback and speed cases).
- Documents: `README.md:147-149`, `PLAYBOOK.md:146` and `149-162`, `TESTING.md:88` and `181`.
- No authored material under `Content` or `Dependencies/RensMarkdownTemplates/src` tells students about Play or Speed (audit claim, not checked again by the orchestrator).

A markup-only removal breaks every diagram. The orchestrator reproduced this on 2026-11-10 in Chromium at 360 x 740 with touch emulation, against `output/` at commit `c13f018`. With Speed and Play stripped from the HTML and the script unchanged, the widget ended in `data-diagram-initialized="error"`, the controls stayed hidden, no SVG rendered, and the reader saw "The interactive diagram renderer could not be loaded." The cause is `state.playButton.addEventListener` on a null element at `wwwroot/js/interactive-diagrams.js:1363`.

After the removal the control row fits on one line. Measured at 360: the three controls need 250.4 px of a 254 px content box, so 3.6 px remain. The row height falls from 103 px to 59 px.

Code that must stay: `showStep`, `stepTo` (as plain navigation), `setScrollLeft` and `setScrollRatio`, the viewport scroll listener's `updateOverflowCues` call, `reserveStepHeight`, `applyLayout`, `updateOverflowCues`, `diagramStates`, and `pruneDisconnectedStates`.

## Expected behavior

The widget shows Previous, the step counter, and Next. No Play button, no Speed control, and no playback code remain. Manual navigation, the proportional scroll carry, the overflow cues, and the `aria-live` step status behave as before. A single-step diagram renders with Previous and Next disabled.

The `diagram-play-speed` localStorage key stays in old browsers and nothing reads it. Add no migration code.

## Acceptance criteria

- [x] `grep -rn -i "play\|speed" wwwroot/js/interactive-diagrams.js Components/InteractiveDiagram.razor tests/fixtures/diagram-fixtures.js` returns no playback or speed hit.
- [x] The script and the Razor component change in the same step. No intermediate state ships markup without the matching script.
- [x] `BlogPageTests.cs:283` expects 2 buttons, and the `data-diagram-speed` assertion is gone.
- [x] A new Jest case covers a single-step widget: it renders, and Previous and Next are disabled.
- [x] A Jest or Playwright case still proves that the live region changes once per manual step.
- [x] At 360 px the control row is one line. Use `justify-between` on `Components/InteractiveDiagram.razor:16` if the row looks left-packed, and keep `flex-wrap`.
- [x] `README.md`, `PLAYBOOK.md`, and `TESTING.md` no longer describe Play or Speed. The gate counts in `TESTING.md:16-24` and `PLAYBOOK.md:26-38` are measured again from the final run.
- [x] The comment at `playwright.config.js:29-33` no longer cites playback tests. Leave the timeout value at 60 seconds. B-002 owns the value.

## Verify

Record the baseline first. `TESTING.md:20` says Jest has 243 tests. `PLAYBOOK.md:33` says 234. The audit ran `npm test` on 2026-11-10 and got 12 suites and 243 tests. `PLAYBOOK.md` is stale.

Safe order, from the audit. Each step keeps every gate green:

1. Delete the Playwright playback tests, helpers, and constants. Run `npm run build:e2e-site`, then `npm run test:e2e`.
2. Delete the Jest speed and playback cases and their helpers. Add the single-step case. Run `npm test`.
3. Delete the assertion at `BlogPageTests.cs:455`. Run `dotnet test tests/Ren.Courses.Tests/Ren.Courses.Tests.csproj`.
4. Delete the script code and the `select:disabled` rule. Run `npm test`.
5. Delete the Razor markup and change `BlogPageTests.cs:283` to 2 in the same step. Run `dotnet test`.
6. Delete fixture lines 379-380. Run all three gates.
7. Update the documents. Run every gate in `TESTING.md` once and record the counts.

Then open a real activity page in a phone-width browser, for example `/articles/cmsc-124-act3`. Confirm that both diagrams render and that Previous and Next work.

## Out of scope

- The Playwright timeout value (B-002).
- The 34 px height of Previous and Next (B-003).
- The step height shift (B-014).
- A cleanup of the `diagram-play-speed` key in readers' browsers.

## Started

2026-11-11 11:02. DeepSeek V4.1 Flash executor in `cmdc`, orchestrated by Claude. Base commit `9986bbf` on `master`, which holds B-010. The executor records the gate baseline in its report.

## Outcome

2026-11-11 12:13. Commit `276f065` is on `origin/master`, as a fast-forward from `9986bbf`. The change is 12 files, 54 lines added, 1613 lines removed.

Counts, from the executor's final runs, each with exit 0: Jest 12 suites and 223 tests (255 minus 34 deleted plus 2 new). .NET 219. Python 11. Playwright 298 (316 minus 9 cases in two browsers). The reviewer ran Jest, .NET, and Python again on the clean committed tree and got the same counts.

Merge review, Codex `gpt-6.1-sol` medium, `VERDICT: PASS`:

- Playback and speed code, markup, CSS, fixtures, and document text left in one commit. Each function on the must-stay list remains, with its call chain.
- No script lookup for Play or Speed remains. `BlogPageTests.cs:283` expects 2 buttons.
- The offline build ID and the versioned script URL change by content hash. No manual version change is necessary.

Limits:

- The 360 px measurement (one line, 53 px high) comes from the test harness. Its buttons lack the production button classes, so it does not prove the production row. Ticket B-028 records that.
- Inferred, not confirmed: the last Playwright run matches the committed tree. The logs hold no commit ID, and the run came before the commit.
- The fixture build met HTTP 429 from the Tectonic host (B-025). By the orchestrator's ruling, the executor borrowed one generated fixture PDF from the B-019 worktree and recorded its hashes. This ticket changes no PDF input.
- Not confirmed: a real activity page on a phone, and the offline update on an installed phone. The owner can check both after the deploy.

Follow-up tickets: B-028 and B-029.

Rollback: `git revert 276f065`.
