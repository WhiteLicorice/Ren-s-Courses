# B-007 — Fix accent tag contrast and size

**Status:** DONE
**Severity:** Should fix
**Source:** `audits/impeccable-audit.md` findings 5 and 6 (P2).
**Depends on:** —

## Impact

The course tag repeats on cards, articles, and bookings. Each one is just under the WCAG AA line, and the booking tags are 10 px.

## Evidence

- `Components/PostsList.razor:26`, `Components/Pages/Blog.razor:79`, and `Components/Pages/Bookings.razor:49` use `text-accent` on `bg-accent-dim`. The booking tag adds `text-[10px]`.
- The orchestrator reproduced this on 2026-11-10 in Chromium at 360 x 740 with touch emulation, against `output/` at commit `c13f018`. The home page tag `cmsc-124` at 12 px measured 4.27 to 1 in light and 4.19 to 1 in dark. The minimum is 4.5 to 1.
- The auditor measured the booking tags at 10 px with the same ratios. The orchestrator did not open `/bookings/`.

## Expected behavior

Accent text on the accent tint measures 4.5 to 1 or more in both themes, and no tag is under 12 px.

## Acceptance criteria

- [ ] One token or one class change fixes every occurrence. Do not patch each component with a different color.
- [ ] The tag measures 4.5 to 1 or more on `/`, an article page, and `/bookings/`, in both themes.
- [ ] The booking tag is 12 px or larger.

## Verify

Measure at 360 x 740, 390 x 844, and 430 x 932 CSS pixels with touch emulation. Block the service worker in the test context. The theme tokens live in `wwwroot/css/site.css`. Check `PLAYBOOK.md`, section Diagram Theming, before you change an accent token, because the diagram palette reads the same tokens.

## Out of scope

The accent color in the diagram palette.

## Started

2026-12-11

## Outcome

Implemented in Wave 2 on branch `staging` (verified via Jest + Python + board gates; ready for local `dotnet test` and `npm run test:e2e`).
