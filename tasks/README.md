# Task board

This board records work for agents in RensCourses. One numbered file is one unit of work. The board is tracked at `tasks/` in the repository root alongside `PRODUCT.md` and `DESIGN.md`.

`AGENTS.md` defines how an agent works. `PLAYBOOK.md` holds the project knowledge. `TESTING.md` is the runbook for every gate. If a ticket conflicts with one of them, stop and correct the ticket before implementation.

The layout follows `melomae/tasks` and `tagpo/tasks`. `validate_board.py` is a port of the melomae validator.

## Folders

| Folder | Contents |
| --- | --- |
| `backlog/` | Tickets `B-001` and later. Each one came from an audit or from the owner. |
| `audits/` | The raw audit reports that the tickets cite. Not task records. |
| `audits/impeccable-evidence/` | The measurement scripts and results behind `audits/impeccable-audit.md`. That report names them under `C:\Users\Ren\AppData\Local\Temp\impeccable-audit-scratch`. That folder no longer exists, and this is the kept copy. |
| `audits/orchestrator-verify.js` | The independent reproduction that the tickets cite as "the orchestrator reproduced this". It serves `output/` through Playwright request routing and needs no server. Run it from the repository root with `node`. |

The audits of 2026-11-10 ran at commit `c13f018`. Two Synthetic DeepSeek V4.1 Flash agents wrote them, one with the `ponytail-audit` skill and one with the `impeccable` skill. Treat an audit claim as a hypothesis until a ticket's `Evidence` section says who confirmed it.

## Skills in `.claude/skills`

| Skill | Source | Synced with |
| --- | --- | --- |
| `impeccable` | Vendored submodule at `.vendored/impeccable` | `.vendored/impeccable-sync.sh` / `.vendored/impeccable-sync.ps1` into `.agents/skills/` and `.claude/skills/` |
| `ponytail` | Vendored submodule at `.vendored/ponytail` | `.vendored/ponytail-sync.sh` / `.vendored/ponytail-sync.ps1` into `.agents/skills/` and `.claude/skills/` |
| `humanizer` | Vendored submodule at `.vendored/humanizer` | `.vendored/humanizer-sync.sh` / `.vendored/humanizer-sync.ps1` into `.agents/skills/` and `.claude/skills/` |

`PRODUCT.md` and `DESIGN.md` live at the repository root. Third-party skills (`impeccable`, `ponytail`, `humanizer`) are pinned as shallow submodules under `.vendored/` and synced to `.agents/skills/` and `.claude/skills/`.

A numbered sprint folder, such as `sprint-1/` with tickets `00` to `999`, is valid when the owner promotes work. The validator reads every folder.

## Executor protocol

When the prompt says `Continue with next task`, do exactly this:

1. Read this file, `AGENTS.md`, `PLAYBOOK.md`, and `TESTING.md`.
2. Run `git status --short` and `git log --oneline -5`.
3. Select the first ticket in `Owner order` that is `TODO` with all dependencies `DONE`. When that list has none, select the lowest such ticket on the board. The owner can name another ticket in the prompt.
4. Do not execute a `BLOCKED` or `CANCELLED` ticket.
5. Open the ticket. Read every file and line that its evidence cites. Confirm that the evidence still holds.
6. Record the base commit, the working-tree state, and the gate baseline under `Started`.
7. Set the ticket and its board row to `IN PROGRESS`.
8. Write the failing test first. Run it. Confirm that it fails for the expected reason.
9. Implement only the selected ticket.
10. Run every command under `Verify`, then the gates that `TESTING.md` names for the files you touched.
11. Set the ticket and its board row to `DONE` only when all gates pass.
12. Record the result and the gate counts under `Outcome`.
13. Update `PLAYBOOK.md`, `README.md`, and `TESTING.md` when the ticket changes what they describe.
14. Stop and report. Do not commit, and do not start another ticket, unless the owner asks.

For a documentation-only or one-line configuration ticket, record the manual check instead of a test.

## Board gate

Run both commands after every edit to the board or to a ticket:

```
python -B tasks/validate_board.py
python -B -m unittest discover -s tasks -p "test_*.py"
```

The `-B` flag stops Python from writing `__pycache__`.

## Ticket format

The validator reads the heading, `**Status:**`, and `**Depends on:**`. They must match the board row exactly. Use `—` for no dependencies.

```
# B-001 — Title in sentence case

**Status:** TODO
**Severity:** Must fix | Should fix | Nice to have
**Source:** Who or what raised it, with the date
**Depends on:** —

## Impact
## Evidence
## Expected behavior
## Acceptance criteria
## Verify
## Out of scope
## Started
## Outcome
```

## Status legend

| Status | Meaning |
| --- | --- |
| `TODO` | An agent may select the ticket after all dependencies are `DONE`. |
| `IN PROGRESS` | An agent started the ticket. Inspect Git before continuing it. |
| `BLOCKED` | A person must supply an input or a decision. |
| `CANCELLED` | The ticket no longer ships. Its file records the reason. |
| `DONE` | The implementation and all verification gates passed. |

The validator rejects any other status value.

## Owner order

The owner set this order on 2026-11-10. Remove a ticket from the list when it is `DONE`.

No owner-order ticket is open. B-010 and B-001 are `DONE`.

## Backlog

| # | Task | Status | Depends on |
| --- | --- | --- | --- |
| B-001 | [Remove Play and Speed from the diagram widget](backlog/B-001-remove-play-and-speed-from-the-diagram-widget.md) | DONE | B-010 |
| B-002 | [Measure the Playwright timeout again after the playback tests leave](backlog/B-002-measure-the-playwright-timeout-again.md) | DONE | B-001 |
| B-003 | [Raise phone tap targets to 44 pixels](backlog/B-003-raise-phone-tap-targets-to-44-pixels.md) | DONE | B-001 |
| B-004 | [Make the mobile table of contents usable by touch](backlog/B-004-make-the-mobile-table-of-contents-usable-by-touch.md) | DONE | — |
| B-005 | [Make calendar agenda labels readable on a phone](backlog/B-005-make-calendar-agenda-labels-readable.md) | DONE | — |
| B-006 | [Fix status badge contrast on material cards](backlog/B-006-fix-status-badge-contrast-on-material-cards.md) | DONE | — |
| B-007 | [Fix accent tag contrast and size](backlog/B-007-fix-accent-tag-contrast-and-size.md) | DONE | — |
| B-008 | [Allow text selection on the calendar page](backlog/B-008-allow-text-selection-on-the-calendar-page.md) | DONE | — |
| B-009 | [Show the offline status explanation on touch](backlog/B-009-show-the-offline-status-explanation-on-touch.md) | DONE | — |
| B-010 | [Fetch only changed entries when the offline snapshot updates](backlog/B-010-fetch-only-changed-entries-when-the-offline-snapshot-updates.md) | DONE | — |
| B-011 | [Add a phone project to the Playwright suite](backlog/B-011-add-a-phone-project-to-the-playwright-suite.md) | DONE | — |
| B-012 | [Keep inline code in table cells at a readable size](backlog/B-012-keep-inline-code-in-table-cells-at-a-readable-size.md) | DONE | — |
| B-013 | [Add a sideways scroll cue to wide tables and code blocks](backlog/B-013-add-a-sideways-scroll-cue-to-wide-tables-and-code-blocks.md) | DONE | — |
| B-014 | [Stop the diagram widget height from changing between steps](backlog/B-014-stop-the-diagram-widget-height-from-changing-between-steps.md) | DONE | B-001 |
| B-015 | [Hide decorative marks from assistive technology and restore footer link contrast](backlog/B-015-hide-decorative-marks-and-restore-footer-link-contrast.md) | DONE | — |
| B-016 | [Create the RensMaterialDepot repository and its read credential](backlog/B-016-create-the-rensmaterialdepot-repository-and-its-read-credential.md) | DONE | — |
| B-017 | [Copy the Content commits into RensMaterialDepot](backlog/B-017-copy-the-content-commits-into-rensmaterialdepot.md) | DONE | B-016, B-021 |
| B-018 | [Pull RensMaterialDepot into Content at build time](backlog/B-018-pull-rensmaterialdepot-into-content-at-build-time.md) | DONE | B-017 |
| B-019 | [Read materials and media from course and material folders](backlog/B-019-read-materials-and-media-from-course-and-material-folders.md) | DONE | — |
| B-020 | [Move the depot materials into course and material folders](backlog/B-020-move-the-depot-materials-into-course-and-material-folders.md) | DONE | B-018, B-019 |
| B-021 | [Remove the favicon placeholders from the content media folders](backlog/B-021-remove-the-favicon-placeholders-from-the-content-media-folders.md) | DONE | — |
| B-022 | [Add a License page at the end of each generated PDF](backlog/B-022-add-a-license-page-at-the-end-of-each-generated-pdf.md) | DONE | B-018 |
| B-023 | [Update the RensMarkdownTemplates pin in every consumer](backlog/B-023-update-the-rensmarkdowntemplates-pin-in-every-consumer.md) | DONE | B-022 |
| B-024 | [Decide whether the offline worker verifies entry bytes](backlog/B-024-decide-whether-the-offline-worker-verifies-entry-bytes.md) | DONE | B-010 |
| B-025 | [Decide what the build does when a PDF cannot be generated](backlog/B-025-fail-the-build-when-a-pdf-cannot-be-generated.md) | DONE | — |
| B-026 | [Let two site builds run at once on one machine](backlog/B-026-let-two-site-builds-run-at-once-on-one-machine.md) | DONE | — |
| B-027 | [Cache the Tectonic directory that the generator reads](backlog/B-027-cache-the-tectonic-directory-that-the-generator-reads.md) | DONE | — |
| B-028 | [Make the diagram fixture carry the production control classes](backlog/B-028-make-the-diagram-fixture-carry-the-production-control-classes.md) | DONE | — |
| B-029 | [Test the diagram live region per action and on manual scroll](backlog/B-029-test-the-diagram-live-region-per-action-and-on-manual-scroll.md) | DONE | — |
| B-030 | [Make the content guard check more than one Markdown file](backlog/B-030-make-the-content-guard-check-more-than-one-markdown-file.md) | DONE | B-018 |
| B-031 | [Align the page URL and the feed segment with the material slug](backlog/B-031-align-the-page-url-and-the-feed-segment-with-the-material-slug.md) | DONE | — |
| B-032 | [Make the relative fixture profile work without a depot checkout](backlog/B-032-make-the-relative-fixture-profile-work-without-a-depot-checkout.md) | DONE | — |
| B-033 | [Make the generator npm install include dev dependencies](backlog/B-033-make-the-generator-npm-install-include-dev-dependencies.md) | DONE | — |
| B-034 | [Fail the build on conflict markers in tracked files](backlog/B-034-fail-the-build-on-conflict-markers-in-tracked-files.md) | DONE | — |
| B-035 | [Generate a PDF from the cached Tectonic bundle without the network](backlog/B-035-generate-a-pdf-from-the-cached-tectonic-bundle-without-the-network.md) | DONE | — |
| B-036 | [Fix calendar PHT term window and phantom prior month](backlog/B-036-fix-calendar-pht-term-window-and-phantom-prior-month.md) | DONE | — |
| B-037 | [Fix RSS case-insensitive frontmatter, XML escaping, and intraday FAQ rebuilds](backlog/B-037-fix-rss-case-insensitive-frontmatter-escaping-and-faq-rebuilds.md) | DONE | — |
| B-038 | [Wire calendar popover dismissal and fix case-insensitive course filtering](backlog/B-038-wire-calendar-popover-dismissal-and-fix-case-insensitive-filtering.md) | DONE | — |
| B-039 | [Remove or pin third-party keepandroidopen.org script](backlog/B-039-remove-or-pin-third-party-keepandroidopen-script.md) | DONE | — |
| B-040 | [Fix offline tooltip selector mismatch in NavMenu](backlog/B-040-fix-offline-tooltip-selector-mismatch.md) | DONE | — |
| B-041 | [Fix accessibility semantics, landmarks, and external link safety](backlog/B-041-fix-accessibility-semantics-landmarks-and-external-links.md) | DONE | — |
| B-042 | [Fix remaining WCAG AA contrast and typography defects](backlog/B-042-fix-wcag-contrast-and-typography-defects.md) | DONE | — |
| B-043 | [Harden client JS guards, deterministic footer year, and dead code cleanup](backlog/B-043-harden-client-js-guards-deterministic-year-and-cleanup.md) | DONE | — |
| B-044 | [Polish UI and README copy per Humanizer audit](backlog/B-044-polish-ui-and-readme-copy-per-humanizer-audit.md) | DONE | — |
| B-045 | [Replace material cards with Moodle-inspired traditional material layout](backlog/B-045-replace-material-cards-with-moodle-style-layout.md) | DONE | B-048 |
| B-046 | [Redesign Showcase for multiple School Years with overlapping courses](backlog/B-046-redesign-showcase-for-multiple-school-years-and-courses.md) | DONE | — |
| B-047 | [Port multi-theme palette and switcher from cmsc-127-harness](backlog/B-047-port-multi-theme-switcher-from-cmsc-127-harness.md) | DONE | — |
| B-048 | [Define formal CourseFrontMatter metadata schema](backlog/B-048-define-formal-course-frontmatter-metadata-schema.md) | DONE | — |
| B-049 | [Split lecture and laboratory into separate courses](backlog/B-049-split-lecture-and-laboratory-into-separate-courses.md) | DONE | — |
| B-050 | [Course metadata frontmatter, Moodle course overview UX, and umbrella course toggle](backlog/B-050-course-metadata-frontmatter-moodle-overview-and-umbrella-toggle.md) | DONE | B-049 |
| B-051 | [Material Mailer umbrella RSS feed and GUID idempotency](backlog/B-051-material-mailer-umbrella-rss-feed-and-guid-idempotency.md) | DONE | B-049 |
| B-052 | [C# build fix, course identity and provider hardening, and route pruning](backlog/B-052-csharp-build-fix-course-identity-provider-hardening-and-route-pruning.md) | DONE | B-050 |
| B-053 | [WCAG AA theme contrast, focus rings, touch targets, and UI accessibility polish](backlog/B-053-wcag-aa-theme-contrast-focus-rings-touch-targets-and-a11y-polish.md) | DONE | B-047, B-050 |
| B-054 | [Python RSS and CI hardening, and docs and board sync](backlog/B-054-python-rss-ci-hardening-and-docs-board-sync.md) | DONE | B-051 |
| B-055 | [C# backend minor polish and micro-optimizations](backlog/B-055-csharp-backend-minor-polish-and-micro-optimizations.md) | DONE | — |
| B-056 | [UI, CSS, and template polish nits](backlog/B-056-ui-css-and-template-polish-nits.md) | DONE | — |
| B-057 | [Client JS, service worker, and Jest fixture polish nits](backlog/B-057-client-js-service-worker-and-jest-fixture-polish-nits.md) | DONE | — |
| B-058 | [CI workflow, feed filename, and content-check script polish nits](backlog/B-058-ci-workflow-feed-filename-and-content-check-polish-nits.md) | DONE | — |
| B-059 | [Repository documentation layout and banner wording polish nits](backlog/B-059-repository-docs-layout-and-banner-wording-polish-nits.md) | DONE | — |
| B-060 | [RensMarkdownTemplates docs, comments, and minor resource polish nits](backlog/B-060-rensmarkdowntemplates-docs-comments-and-resource-polish-nits.md) | DONE | — |
| B-061 | [Wave 6 C# backend project and whitespace-tag polish nits](backlog/B-061-wave-6-csharp-backend-project-and-whitespace-tag-nits.md) | DONE | — |
| B-062 | [Wave 6 UI aria-label and calendar tabindex polish nits](backlog/B-062-wave-6-ui-aria-label-and-calendar-tabindex-nits.md) | DONE | — |
| B-063 | [Wave 6 client JS and E2E dead code and unused import nits](backlog/B-063-wave-6-client-js-and-e2e-dead-code-nits.md) | DONE | — |
| B-064 | [Wave 6 gitignore unreachable vscode negation rules nit](backlog/B-064-wave-6-gitignore-unreachable-vscode-negation-nit.md) | DONE | — |
| B-065 | [Wave 6 TESTING.md and DESIGN.md minor wording alignment nits](backlog/B-065-wave-6-testing-and-design-docs-minor-alignment-nits.md) | DONE | — |
| B-066 | [Wave 6 RensMarkdownTemplates csproj, HTTP disposal, and CLI parsing nits](backlog/B-066-wave-6-rensmarkdowntemplates-csproj-http-and-cli-nits.md) | DONE | — |
| B-067 | [Wave 7 C# launchSettings nesting and legacy test namespace nits](backlog/B-067-wave-7-csharp-launchsettings-and-test-namespace-nits.md) | DONE | — |
| B-068 | [Wave 7 Null.razor profanity comment nit](backlog/B-068-wave-7-null-razor-comment-polish-nit.md) | DONE | — |
| B-069 | [Wave 7 E2E calendar wait, console logging, evidence gating, and showcase empty-state nits](backlog/B-069-wave-7-e2e-and-showcase-empty-state-nits.md) | DONE | — |
| B-070 | [Wave 7 RensMarkdownTemplates test helper, cache dedup, and pipeline hash nits](backlog/B-070-wave-7-rensmarkdowntemplates-helper-cache-and-hash-nits.md) | DONE | — |
| B-071 | [Wave 8 C# backend comment polish nits](backlog/B-071-wave-8-csharp-backend-comment-polish-nits.md) | DONE | — |
| B-072 | [Wave 8 Svg.razor stale FIXME comment nit](backlog/B-072-wave-8-svg-razor-stale-fixme-comment-nit.md) | DONE | — |
| B-073 | [Wave 8 client JS fallback and passive scroll listener nits](backlog/B-073-wave-8-client-js-fallback-and-passive-scroll-nits.md) | DONE | — |
| B-074 | [Wave 8 task board metadata consistency nit for B-067 through B-070](backlog/B-074-wave-8-task-board-metadata-consistency-nit.md) | DONE | — |
| B-075 | [Wave 8 PLAYBOOK.md stale Blog.razor line anchor nit](backlog/B-075-wave-8-playbook-stale-blog-razor-line-anchor-nit.md) | DONE | — |
| B-076 | [Wave 8 RensMarkdownTemplates test helper stdout, SHA256 disposal, and comment nits](backlog/B-076-wave-8-rensmarkdowntemplates-stdout-sha256-and-comment-nits.md) | DONE | — |
| B-077 | [Add Courses tab, dedicated course pages, and slim down Materials course overview](backlog/B-077-add-courses-tab-and-move-course-details-from-materials.md) | DONE | B-050, B-052 |
| B-078 | [Add Courses E2E mobile/desktop parity tests and sync documentation](backlog/B-078-courses-e2e-mobile-parity-and-docs-sync.md) | DONE | B-077 |
| B-079 | [Remove course description, prerequisites, and item count from landing home page accordions](backlog/B-079-remove-course-summary-details-from-home-accordion.md) | DONE | B-077 |
| B-080 | [Restore headless LMS lead blurb on landing home page](backlog/B-080-restore-headless-lms-blurb-on-home-page.md) | DONE | — |
| B-081 | [Replace navbar theme dropdown with a Palette icon switcher](backlog/B-081-palette-icon-theme-switcher.md) | DONE | — |
| B-082 | [Replace course overview strip with clickable course title link](backlog/B-082-replace-course-overview-strip-with-clickable-course-title.md) | IN PROGRESS | B-079 |
| B-083 | [Refactor article page layout with left TOC sidebar and symmetrical wider reading column](backlog/B-083-refactor-article-page-layout-with-left-toc.md) | IN PROGRESS | — |

Tickets B-016 to B-023 came from the owner on 2026-11-11, at commit `c13f018`. B-016 to B-021 move `Content` to the private repository `RensMaterialDepot`. B-022 and B-023 add a License page to the PDF template. Four of them change another repository: B-017 and B-020 work in the depot, B-022 works in `RensMarkdownTemplates`, and B-023 also works in `D:\Courses\RensMaterials`. The owner did not place them in `Owner order`.

Tickets B-024 to B-027 came from the orchestration run of 2026-11-11. B-024 is finding F2 of the Codex review of B-010. B-025 and B-026 record two build faults that the executors met in separate worktrees. B-027 is finding F4 of the Codex review of B-019. B-028 and B-029 are findings 1 and 3 of the Codex review of B-001. B-030 is finding 3 of the Codex review of B-018.

Tickets B-036 to B-044 came from the 2026-12-11 Ponytail, Impeccable, and Humanizer audits at commit `04e2d00` (see `audits/ponytail-audit-2026-12-11.md` and `audits/impeccable-humanizer-audit-2026-12-11.md`). B-045 through B-047 (all `DONE`) record the owner's 2026-12-11 mobile-first UI/UX updates: Moodle-inspired materials layout, multi-School-Year Showcase, and the 17-theme switcher ported from `cmsc-127-harness`. Tickets B-052 to B-054 record the post-B-051 audit fix wave.
