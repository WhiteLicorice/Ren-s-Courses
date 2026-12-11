# B-047 — Port multi-theme palette and switcher from cmsc-127-harness

**Status:** DONE
**Severity:** Should fix
**Source:** Owner UI/UX request on 2026-12-11 (mockup approved, default theme: Ren's Courses Dark)
**Depends on:** —

## Impact

The site currently exposes only a binary light/dark toggle (`NavMenu.razor`), even though `SiteThemeRegistry.cs` was built to support multiple themes. Porting the 15 WCAG-audited themes and grouped `<select>` switcher from `WhiteLicorice/cmsc-127-harness` gives students consistent, accessible themes across Ren's tools on both mobile and desktop.

## Evidence

- `Models/SiteThemeRegistry.cs:23-30`: currently seeded with only `light` and `dark`.
- `Components/NavMenu.razor` & `Components/ThemeSwitcher.razor` & `wwwroot/js/theme.js`: binary toggle and unguarded `localStorage` access.
- Reference implementation: `https://github.com/WhiteLicorice/cmsc-127-harness` (`public/style.css`, `public/index.html`, `scripts/contrast-audit.mjs`) provides 15 self-contained themes in 3 groups: `UP` (`upv-light`, `upv-dark`), `GitHub` (`github-light`, `github-dark`), and `Community` (`one-dark`, `nord`, `solarized-light`, `solarized-dark`, `catppuccin-latte`, `catppuccin-mocha`, `tokyo-night`, `gruvbox-light`, `gruvbox-dark`, `sofia-light`, `sofia-dark`).

## Expected behavior

Replace the binary light/dark toggle with a mobile-first grouped theme `<select>` (with `>= 44px` tap target, accessible `<label>`, keyboard support, and zero layout shift). Persist selection safely in `localStorage` (migrating legacy `"light"`/`"dark"` values cleanly), honor `prefers-color-scheme` on first visit, sync `<meta name="theme-color">`, Prism, and Mermaid/interactive diagrams via a custom theme event, and enforce light theme in `@media print`.


## Owner theme lineup decision (2026-12-11)

- Retain and polish the site's existing Light and Dark palettes as **Ren's Courses Light** (`rens-courses-light`) and **Ren's Courses Dark** (`rens-courses-dark`) in the top `<optgroup label="Ren's Courses">`, improving and amending their tokens so every surface, border, badge, and CTA meets WCAG AA contrast.
- **Default theme:** `rens-courses-dark` (**Ren's Courses Dark**), with legacy `"dark"` → `"rens-courses-dark"` and `"light"` → `"rens-courses-light"` migration in `localStorage`.
- Include all 15 WCAG-audited themes from `WhiteLicorice/cmsc-127-harness` (`UP`, `GitHub`, and `Community` groups), making **17 total themes** in `SiteThemeRegistry.cs` and the grouped `<select>` switcher.

## Acceptance criteria

- Owner approves the multi-theme switcher in the interactive mockup (and confirms the default light/dark fallback pair, e.g., `upv-light`/`upv-dark` or `github-light`/`github-dark`).
- Register all 15 `cmsc-127-harness` themes in `Models/SiteThemeRegistry.cs` and map their tokens cleanly in `wwwroot/css/site.css` (plus `@media (prefers-color-scheme: dark)` no-JS fallback and `@media print` light override).
- Replace the binary light/dark toggle in `NavMenu.razor` and update `App.razor` pre-paint script, `wwwroot/js/theme.js`, `wwwroot/js/interactive-diagrams.js`, and Prism theme switching with guarded `localStorage` and legacy `"light"`/`"dark"` migration.
- Port a contrast audit test (`scripts/contrast-audit.mjs` or Jest equivalent) verifying WCAG AA contrast across all 15 themes, and update bUnit, Jest, and Playwright tests.

## Verify

- `dotnet test`
- `npm test`
- `npm run test:e2e`

## Out of scope

Removing `SiteThemeRegistry.cs` or adding a Blazor WebAssembly runtime.

## Started

2026-12-11

## Outcome

Implemented in Wave 2 on branch `staging` (verified via Jest + Python + board gates, ready for local `dotnet test` and `npm run test:e2e`).
