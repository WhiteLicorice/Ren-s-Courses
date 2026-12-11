# B-043 — Harden client JS guards, deterministic footer year, and dead code cleanup

**Status:** DONE
**Severity:** Should fix
**Source:** Ponytail + Impeccable audits of 2026-12-11 at commit 04e2d00 (Ponytail #9 to #12, Impeccable N-15 to N-18)
**Depends on:** —

## Impact

Malformed URL hashes break TOC ScrollSpy (`toc.js:196`), unguarded `localStorage` breaks theme init in restricted contexts (`App.razor:52`, `theme.js:54-56`), and `MainLayout.razor:33` uses wall-clock `DateTime.Now.Year` instead of `BuildTimeProvider.LocalNow.Year`. In addition, the hidden `#scroll-btn` remains keyboard-focusable, the copy-code button lacks SR feedback, and dead `animate-fade-in` / `BlogPostStorageAddress` clutter the codebase.

## Evidence

- `wwwroot/js/toc.js:196`, `wwwroot/js/theme.js:54-56`, `Components/App.razor:52`
- `Components/Layout/MainLayout.razor:33`, `Program.cs:300`
- `Components/Pages/Blog.razor:262-270`, `wwwroot/js/scroll-button.js:24-36`, `wwwroot/js/code-features.js:47-65`
- `Models/SiteThemeRegistry.cs:26-27` (`theme-color` alignment with `--bg-base`)

## Expected behavior

All client guards handle malformed hashes and storage errors gracefully, the footer year is deterministic in PHT, `#scroll-btn` and the copy button are keyboard/SR accessible, `theme-color` matches `--bg-base`, and dead code is removed.

## Acceptance criteria

- Wrap `decodeURIComponent` and `localStorage` calls in `try/catch`.
- Use `BuildTimeProvider.LocalNow.Year` in `MainLayout.razor:33`.
- Manage `tabindex` on `#scroll-btn` and add SR copy feedback in `code-features.js`.
- Align `SiteThemeRegistry.cs` `ThemeColor` with `--bg-base` and remove `BlogPostStorageAddress` / dead `animate-fade-in`.
- Add Jest and bUnit tests for each guard.

## Verify

- `npm test`
- `dotnet test`

## Out of scope

Interactive diagram layout changes.

## Started

2026-12-11

## Outcome

Implemented in Wave 2 on branch `staging` (verified via Jest + Python + board gates, ready for local `dotnet test` and `npm run test:e2e`).
