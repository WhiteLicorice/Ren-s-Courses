# B-081 — Replace navbar theme dropdown with a Palette icon switcher

**Status:** DONE
**Severity:** Must fix
**Source:** Owner UI request with screenshot on 2026-12-12
**Depends on:** —

## Impact

The navbar theme switcher (`Components/ThemeSwitcher.razor`) currently renders a wide text `<select>` showing the active theme name (`Ren's Courses Dark v`), which takes disproportionate horizontal space in the header bar and feels heavy compared to the adjacent icon controls. Replacing the large dropdown trigger with a compact Palette icon button improves navbar balance, visual craft, and mobile/desktop parity while keeping all 17 grouped themes accessible.

## Evidence

- `Components/ThemeSwitcher.razor` renders a full-width text `<select data-theme-select>` inside `Components/Layout/NavMenu.razor:93` (desktop) and `Components/Layout/NavMenu.razor:140` (mobile).
- `wwwroot/js/theme.js` binds to `select[data-theme-select], #theme-select` and exposes `window.switchPrismTheme` and `window.initThemeSwitcher`.

## Expected behavior

1. Replace the wide text `<select>` trigger in `Components/ThemeSwitcher.razor` with a compact, accessible **Palette icon** button (`>= 44px` touch target on mobile, matching desktop icon controls) that opens a grouped theme picker popover/menu (preserving all 17 themes grouped by `SiteThemeRegistry.Groups`, active theme indicator, keyboard support including Escape/click-outside dismissal, `aria-label`, `aria-expanded`, and `aria-controls`).
2. Ensure mobile-first UI/UX and desktop/mobile parity across `Components/Layout/NavMenu.razor`, `Components/ThemeSwitcher.razor`, and `wwwroot/css/site.css` (applying the vendored `impeccable` skill).
3. Update `wwwroot/js/theme.js` so selecting a theme from the Palette icon menu updates `data-theme`, `localStorage`, `<meta name="theme-color">`, active-option state across both desktop and mobile switchers, and dispatches the theme change event (preserving `window.switchPrismTheme` compatibility).
4. Update JS unit tests (`wwwroot/js/__tests__/theme.test.js`), `.NET` tests, Playwright E2E tests (`tests/e2e/theme.spec.js` and any related specs), and `TESTING.md` so all gates pass with 0 warnings and 0 errors.

## Acceptance criteria

- [x] Navbar displays a compact Palette icon trigger instead of the wide text theme dropdown on desktop, with clean desktop/mobile parity.
- [x] All 17 grouped themes remain selectable with clear active state, keyboard navigation, Escape/click-outside close, and `>= 44px` mobile touch targets.
- [x] Zero horizontal overflow on desktop (`1280px`) and mobile (`375px`).
- [x] `.NET` build has 0 warnings and 0 errors, and all `.NET`, `JS`, and relevant E2E tests pass.
- [x] `TESTING.md` reflects exact live test counts.

## Verify

```bash
dotnet build tests/Ren.Courses.Tests/Ren.Courses.Tests.csproj --no-incremental
dotnet test tests/Ren.Courses.Tests/Ren.Courses.Tests.csproj --no-build
npm test
python3 -B tasks/validate_board.py && python3 -B -m unittest discover -s tasks -p "test_*.py"
```

## Out of scope

- Changing the set of 17 themes or color token palettes.

## Started

2026-12-12 on branch `feat/b-081-palette-icon-theme-switcher` (base `149fb71e341d1e87f890f9755c0eac4743cda6b2`).

## Outcome

Completed on `feat/b-081-palette-icon-theme-switcher` (`96439e6`), verified by independent review (`VERDICT: PASS`), and fast-forward merged into `backlog`. Replaced the wide `<select>` theme dropdown with a compact Palette SVG icon button and grouped 17-theme popover with swatches, checkmarks, keyboard navigation, Escape/click-outside/scroll dismissal, `>= 44px` mobile touch targets, desktop/mobile parity, and updated `.NET` (`523` total: `517` passing, `6` skipped), Jest (`406` tests across `18` suites), E2E specs, `DESIGN.md`, and `TESTING.md`.
