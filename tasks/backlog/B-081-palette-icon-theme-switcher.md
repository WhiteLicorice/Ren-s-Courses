# B-081 — Replace navbar theme dropdown with a Palette icon switcher

**Status:** TODO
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

- [ ] Navbar displays a compact Palette icon trigger instead of the wide text theme dropdown on desktop, with clean desktop/mobile parity.
- [ ] All 17 grouped themes remain selectable with clear active state, keyboard navigation, Escape/click-outside close, and `>= 44px` mobile touch targets.
- [ ] Zero horizontal overflow on desktop (`1280px`) and mobile (`375px`).
- [ ] `.NET` build has 0 warnings and 0 errors, and all `.NET`, `JS`, and relevant E2E tests pass.
- [ ] `TESTING.md` reflects exact live test counts.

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

_Not started._

## Outcome

_Pending._
