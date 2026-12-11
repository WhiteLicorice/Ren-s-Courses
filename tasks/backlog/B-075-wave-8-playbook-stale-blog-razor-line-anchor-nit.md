# B-075 — Wave 8 PLAYBOOK.md stale Blog.razor line anchor nit

**Status:** DONE
**Severity:** Nice to have
**Source:** Wave 8 Ponytail docs and copy audit on 2026-12-11.
**Depends on:** —

## Impact

`PLAYBOOK.md:265` cites `Components/Pages/Blog.razor:255` as the sticky TOC scroll container, which shifted to line 259 after `<PageTitle>` elements were added in Wave 7.

## Evidence

- `PLAYBOOK.md:265`: References `Components/Pages/Blog.razor:255`, whereas line 255 is now `</article>` and the sticky TOC container is at `Components/Pages/Blog.razor:259`.

## Why this does not block the current wave

Documentation prose and all automated verification gates pass cleanly.

## Expected behavior

- Update `PLAYBOOK.md:265` to reference `Components/Pages/Blog.razor:259` (or describe the sticky TOC container element without a brittle line number).

## Promotion condition

Promote during the next documentation maintenance pass.

## Acceptance criteria

- `PLAYBOOK.md` references the accurate sticky TOC container location in `Components/Pages/Blog.razor`.

## Outcome

Resolved and verified on the `backlog` branch on 2026-12-11.
