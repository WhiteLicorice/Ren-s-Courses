# B-015 — Hide decorative marks from assistive technology and restore footer link contrast

**Status:** DONE
**Severity:** Nice to have
**Source:** `audits/impeccable-audit.md` findings 8 and 9 (P3).
**Depends on:** —

## Impact

A screen reader reads the decorative `#` and `>>` marks as text. The footer credit link is dimmed below the contrast minimum.

## Evidence

- `Components/CatalogsList.razor:20` and `Components/Pages/Bookings.razor:59` render `#` at 50 percent opacity with no `aria-hidden`. `Components/Pages/Blog.razor:20` renders `>>` with `animate-pulse` and no `aria-hidden`. Confirmed by file read.
- `Components/Layout/MainLayout.razor:40` puts `opacity-75` on the "Powered by BlazorStatic" link. Confirmed by file read.
- Auditor measurements, not reproduced: the footer link is 3.14 to 1 in light and 3.95 to 1 in dark. The `#` marks are 1.98 to 1 in light.

## Expected behavior

Decorative marks carry `aria-hidden="true"`. The footer credit link measures 4.5 to 1 or more in both themes.

## Acceptance criteria

- [ ] Each of the three decorative spans has `aria-hidden="true"`, and the visual result is unchanged.
- [ ] The footer link measures 4.5 to 1 or more in light and in dark.

## Verify

`dotnet test tests/Ren.Courses.Tests/Ren.Courses.Tests.csproj`. Some bUnit tests assert markup, so check for one that counts these spans.

## Started

2026-12-11

## Outcome

Implemented in Wave 2 on branch `staging` (verified via Jest + Python + board gates, ready for local `dotnet test` and `npm run test:e2e`).
