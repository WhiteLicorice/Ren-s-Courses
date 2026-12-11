# B-041 — Fix accessibility semantics, landmarks, and external link safety

**Status:** DONE
**Severity:** Must fix
**Source:** Impeccable audit of 2026-12-11 at commit 04e2d00 (Findings N-02, N-03, N-04, N-05, N-09, N-10, N-12, N-13, N-14)
**Depends on:** —

## Impact

Multiple WCAG AA / ARIA failures affect keyboard and screen-reader users: unlabeled Calendar month buttons, mobile Showcase links losing their names, `CourseFilter` Show All failing light contrast (`2.42:1`) and missing `aria-pressed`, dead `@onclick:stopPropagation` with nested `<a>` in `<summary>`, duplicate `<header>`, unlabeled `<nav>` landmarks, skipped `<h1>` to `<h3>` headings, `href="javascript:void(0)"` in FAQs, unhidden decorative ASCII/SVGs, and `target="_blank"` links missing `rel="noopener noreferrer"`.

## Evidence

- `Components/Pages/Calendar.razor:53-78,64,236-257`
- `Components/ProjectsList.razor:18-35,111-132`
- `Components/CourseFilter.razor:11-20` and `wwwroot/js/course-filter.js:25-37`
- `Components/Layout/MainLayout.razor:15,35,41` and `Components/Layout/NavMenu.razor:35,43,74,110,127,156,171`
- `Components/Pages/FAQs.razor:45,53`
- `Components/PostsList.razor:34,101-104`, `Components/Pages/Bookings.razor:57`, `Components/Pages/Blog.razor:22,219-220,227,244,254,265`

## Expected behavior

Every interactive control has an accessible name, `type="button"`, and valid ARIA state; landmarks and heading hierarchy are clean; Showcase cards have no nested `<a>` in `<summary>`; FAQ links avoid `javascript:void(0)`; decorative marks carry `aria-hidden="true"`; and all `target="_blank"` links set `rel="noopener noreferrer"`.

## Acceptance criteria

- Fix all 9 cited accessibility issues across Razor components and JS (`course-filter.js`, `calendar.js`).
- Verify `CourseFilter` Show All contrast passes 4.5:1 in light and dark mode.
- Add bUnit and Jest regression tests covering landmarks, ARIA states, and `rel="noopener noreferrer"`.

## Verify

- `npm test`
- `dotnet test`

## Out of scope

Phone tap target sizing (tracked by `B-003`).

## Started

2026-12-11

## Outcome

Implemented in Wave 2 on branch `staging` (verified via Jest + Python + board gates; ready for local `dotnet test` and `npm run test:e2e`).
