# B-053 — WCAG AA theme contrast, focus rings, touch targets, and UI accessibility polish

**Status:** DONE
**Severity:** Must fix
**Source:** Post-B-051 audit on 2026-12-11: enforce WCAG AA contrast across all 17 themes, wire `data-color-scheme` and semantic status tokens, fix `/faqs` shared `localStorage` filtering, restore clipped focus rings, and raise mobile touch targets to 44px.
**Depends on:** B-047, B-050

## Impact

Hardcoded `text-white` on `bg-accent` failed WCAG AA contrast across all 10 dark themes with pastel accents, and 6 themes failed 4.5:1 contrast for `--text-dim` or `--accent` on `--surface-hover`. In addition, Tailwind `dark:` variants only matched `[data-theme="dark"]`, hardcoded badge palette colors diverged from theme tokens, `/faqs` could render blank when `localStorage` held tags from another page, `<summary>` focus rings clipped inside `overflow-hidden` cards, and several mobile interactive controls fell below 44px.

## Evidence

- `wwwroot/css/site.css` lacked `--accent-contrast` and measured below 4.5:1 on `--surface-hover` in `catppuccin-latte`, `one-dark`, `gruvbox-dark`, `solarized-dark`, `solarized-light`, and `nord`.
- `Styles/app.css`, `Components/App.razor`, and `wwwroot/js/theme.js` did not expose `data-color-scheme="dark"`/`"light"` or semantic status tokens (`--pass`, `--fail`, `--warn`, `--info`).
- `Components/Pages/Blog.razor` had `href="/"` on the 404 root link and lacked `flex-wrap` on the article tag bar.
- `wwwroot/js/course-filter.js` applied stored `localStorage` tags verbatim on `/faqs` even when none matched the rendered chips, and `FAQs.razor` lacked a `[data-materials-empty]` element.
- `wwwroot/css/site.css` forced `border-radius: 2px` on `:focus-visible`, and `<summary>` elements inside `overflow-hidden` `<details>` lacked negative outline offset.

## Expected behavior

- All 17 themes define `--accent-contrast` and meet WCAG AA (>= 4.5:1) for `--accent-contrast` on `--accent` and for `--text-main`, `--text-dim`, and `--accent` on `--bg-base`, `--bg-surface`, and `--surface-hover`.
- `data-color-scheme` tracks light/dark across all 17 themes, `@custom-variant dark` binds to `[data-color-scheme="dark"]`, and status badges use semantic CSS tokens.
- `Blog.razor` uses `href=""` for the 404 home link, wraps article tags cleanly, and provides >= 44px mobile touch targets on header tags, `Submit`, and submission links.
- `initCourseFilter()` intersects stored `localStorage` tags with rendered `.course-filter-chip[data-tag]` values without clobbering `localStorage`, and `FAQs.razor` provides `[data-materials-empty]`.
- Focus rings render unclipped on `<summary>` elements without forced 2px radius overrides, and `PostsList.razor`, `Materials.razor`, `CatalogsList.razor`, `ProjectsList.razor`, and `FAQs.razor` apply clean headings, labels, pluralization, and `aria-hidden` polish.

## Acceptance criteria

- [x] `--accent-contrast` added to all 17 themes and `@media print`, and the 6 failing themes tuned to >= 4.5:1 on `--surface-hover`.
- [x] `Styles/app.css`, `App.razor`, `theme.js`, `PostsList.razor`, and `CourseFilter.razor` wired to `data-color-scheme`, semantic badge tokens, and `text-accent-contrast`.
- [x] `Blog.razor`, `FAQs.razor`, `Materials.razor`, `PostsList.razor`, `CatalogsList.razor`, `ProjectsList.razor`, `course-filter.js`, and `showcase-filter.js` updated for touch targets, focus rings, `/faqs` `localStorage` intersection, and accessibility semantics.
- [x] Jest tests expanded in `theme-contrast.test.js`, `theme.test.js`, and `course-filter.test.js` and passing in full.

## Verify

Run `npm test -- --no-coverage --ci`, `python3 -B tasks/validate_board.py`, and `env -u BASH_ENV bash .github/utils/check_conflict_markers.sh`.

## Out of scope

- Adding new themes beyond the existing 17 themes.

## Started

Base commit: `b7f9863` on `staging` (`Ren-s-Courses`).

## Outcome

- Verified programmatically across all 17 themes: `--accent-contrast` on `--accent` ranges from 5.19:1 (`github-light`) to 9.38:1 (`upv-dark`), `--text-dim` on `--surface-hover` is at least 4.58:1 (`one-dark`), and `--accent` on `--surface-hover` is at least 4.59:1 (`rens-courses-light`), with all 6 previously failing themes above 4.61:1.
- Completed all `bg-accent` + `text-accent-contrast` updates (including `MainLayout.razor`, `Bookings.razor`, and `Calendar.razor`), focus-ring, touch-target, `/faqs` filter intersection, and Razor accessibility/microcopy fixes.
- Jest gate passed: 16 suites, 303 tests.
