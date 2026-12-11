# B-042 — Fix remaining WCAG AA contrast and typography defects

**Status:** DONE
**Severity:** Should fix
**Source:** Impeccable audit of 2026-12-11 at commit 04e2d00 (Findings N-06, N-07, N-08, N-11, N-19)
**Depends on:** —

## Impact

Calendar weekend headers (`2.58:1` to `3.14:1`), light-mode calendar event badges (`4.31:1` to `4.42:1`), dark-mode white text on `--accent` (`3.76:1`), dimmed empty-state messages (`2.04:1` to `3.95:1`), `10px` Showcase year labels, and justified project abstracts fail WCAG AA readability standards.

## Evidence

- `Components/Pages/Calendar.razor:96,102,124,132,153,160` and `Services/CalendarEventProvider.cs:74,127,142,158,172-177`
- `wwwroot/css/site.css:14` (`--accent: #ef4444` with `text-white`)
- `Components/Pages/FAQs.razor:24`, `Blog.razor:37`, `Bookings.razor:24`, `Projects.razor:32` (`opacity-50` / `opacity-75`)
- `Components/ProjectsList.razor:60,103` (`text-[10px]`, `text-justify`)

## Expected behavior

All affected text surfaces meet >= 4.5:1 WCAG AA contrast in both themes, labels stay >= 12px, undefined `hover:text-accent-hover` is removed, and project abstracts are left-aligned.

## Acceptance criteria

- Upgrade contrast classes and dark-mode accent button/badge fill (`#dc2626` with white or `#0d1117` on `#ef4444`).
- Remove `opacity-50`/`opacity-75` on empty states, replace `text-[10px]` with `text-xs`, and remove `text-justify`.
- Verify contrast mathematically and via tests.

## Verify

- `dotnet test`
- `npm test`

## Out of scope

Accent tag contrast on `PostsList`/`Blog`/`Bookings` (tracked by `B-007`).

## Started

2026-12-11

## Outcome

Implemented in Wave 2 on branch `staging` (verified via Jest + Python + board gates, ready for local `dotnet test` and `npm run test:e2e`).
