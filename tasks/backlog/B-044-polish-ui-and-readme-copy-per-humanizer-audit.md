# B-044 — Polish UI and README copy per Humanizer audit

**Status:** DONE
**Severity:** Should fix
**Source:** Humanizer audit of 2026-12-11 at commit 04e2d00 (Findings C-01..C-05)
**Depends on:** —

## Impact

Home hero lead includes legal boilerplate (`All rights reserved.`), Razor UI mixes `Post`/`Materials` terminology and unguarded plurals (`1 materials`), offline tooltips repeat a 15-word preamble on narrow phones, and `README.md` has minor fragment/filler/spelling inconsistencies.

## Evidence

- `appsettings.json:10` & `Program.cs:301` (`BlogLead`)
- `Components/Pages/Blog.razor:38,50`, `Components/Pages/Materials.razor:41`, `Components/Pages/Projects.razor:58`
- `wwwroot/js/site.js:48-65` & `Components/Layout/NavMenu.razor:15,24`
- `README.md:186,188,192,194,220-225,309,338,361`

## Expected behavior

Student-facing copy is concise, consistent in terminology and pluralization, and `README.md` passes `humanizer` and `humanifier` cleanly.

## Acceptance criteria

- Remove `All rights reserved.` from `BlogLead`.
- Fix `404 - Material not found`, lowercase `No materials available.`, and singular/plural counts.
- Shorten `OFFLINE_STATE_COPY` to lead with actionable status.
- Clean `README.md` fragments, filler word `actually`, and spelling consistency, and pass `humanifier` lint/eval.

## Verify

- `npm test`
- `dotnet test`
- `python3 scripts/prose-lint/lint_prose.py` (humanifier)

## Out of scope

Rewriting `PLAYBOOK.md` or `TESTING.md`.

## Started

2026-12-11

## Outcome

Implemented in Wave 2 on branch `staging` (verified via Jest + Python + board gates, ready for local `dotnet test` and `npm run test:e2e`).
