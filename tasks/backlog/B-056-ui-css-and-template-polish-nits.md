# B-056 — UI, CSS, and template polish nits

**Status:** DONE
**Severity:** Nice to have
**Source:** Wave 5 Impeccable UI/CSS audit and independent review on 2026-12-11.
**Depends on:** —

## Impact

Minor CSS duplication, duplicate head metadata, and small semantic/visual polish items remain in Razor templates and `site.css`. They do not break layout or accessibility compliance, so they are deferred.

## Evidence

- `wwwroot/css/site.css:888-890,922`: Duplicate `max-width` declarations on `.offline-status-tooltip`.
- `wwwroot/css/site.css:803-806,1290-1293`: `.theme-select:focus-visible` and `.diagram-viewport:focus-visible` duplicate the global `:focus-visible` rule.
- `wwwroot/css/site.css:1429-1439`: In `@media (forced-colors: active)`, pair `a[aria-current="page"]:focus-visible` with `outline: 2px solid CanvasText` alongside `button[aria-pressed="true"]:focus-visible`.
- `Components/Layout/MainLayout.razor:4-6`: Duplicates `<link rel="apple-touch-icon">` already declared in `Components/App.razor:12`.
- `Components/Pages/Blog.razor:118-119`, `Components/PostsList.razor:120-122`, `wwwroot/js/toc.js:141,151-153`: Hide decorative `•` and `//` separators with `aria-hidden="true"`, add `datetime` to `<time>`, rely on CSS `truncate` instead of slicing `innerText` at 35 chars, and add `8px` left padding on `H1` TOC entries.
- `Components/Pages/Projects.razor:44,54,72,82,91` and `Components/Pages/FAQs.razor:49-58`: Add `tabular-nums` to Showcase counters and switch FAQ TOC list from `list-inside` to `list-outside pl-5`.

## Expected behavior

- Remove duplicate CSS and `<link rel="apple-touch-icon">` declarations.
- Add `a[aria-current="page"]:focus-visible` forced-colors rule and complete minor semantic/typography polish.

## Acceptance criteria

- Jest and Playwright E2E suites pass with 0 failures.

## Outcome

Resolved and verified on the `backlog` branch on 2026-12-11.
