# Impeccable UI/UX, Accessibility & Humanizer Copy Audit — `WhiteLicorice/Ren-s-Courses`

- **Date:** 2026-12-11
- **Repository:** `/working_dir/c_100a440c887a66c1/Ren-s-Courses`
- **Audited commit:** `04e2d00` (`Merge branch 'mermaid-opaque'`)
- **Method:** Static source inspection across `Components/`, `Styles/`, `wwwroot/css/`, `wwwroot/js/`, `Services/`, `Models/`, `menu.json`, `appsettings.json`, `playwright.config.js`, and `README.md`, plus exact sRGB/WCAG 2.1 contrast calculation against the live token values in `wwwroot/css/site.css`. No tracked files were modified.
- **Reference skills:** `.agents/skills/impeccable/SKILL.md` (v4.13.8) and `.agents/skills/humanizer/SKILL.md` (v4.0.0).
- **Prior audit baseline:** `tasks/audits/impeccable-audit.md` (2026-11-10, commit `c13f018`) and `tasks/README.md` (`B-001`..`B-035`).

---

## 1. Backlog Reconciliation (`04e2d00`)

Reconciliation of all 8 non-DONE UI/UX, accessibility, and testing tickets in `tasks/backlog/` against current HEAD `04e2d00`:

| Ticket | Board Status | Actual Status at `04e2d00` | Evidence & Notes |
| --- | --- | --- | --- |
| **B-003** (Phone tap targets >= 44px) | `TODO` | **OPEN** | All listed targets remain under 44px: `InteractiveDiagram.razor:18,24` (`py-2 text-xs` = 34px), `CourseFilter.razor:12` & `Calendar.razor:44` (`py-1 text-xs` = 26px), `site.css:298-299` copy button (`2rem` = 32px), `site.css:117-118` offline badge (`2rem` = 32px), `Blog.razor:137,153,242,262`, `Materials.razor:49,76`, `NavMenu.razor:27,142,157`, `Calendar.razor:54,70`, `MainLayout.razor:24`. Note: `NavMenu.razor:12` (`.offline-status-control`, `margin: -0.5rem`) and `:27` (logo, `-m-1.5`) still sit 0px apart. |
| **B-005** (Calendar agenda labels readable on phone) | `IN PROGRESS` | **DONE in code (board stale)** | Fixed in commit `f4e2418` (`fix: make the calendar agenda labels readable`). `Components/Pages/Calendar.razor:211` and `:218` now render `<span class="text-xs text-text-main block">@evt.Tooltip</span>` (12px, full opacity, `text-text-main` = >11:1 dark / >14:1 light). Commit `f4e2418` also added 271 lines of E2E tests in `tests/e2e/calendar.spec.js` and updated `PLAYBOOK.md` and `TESTING.md`. Only `tasks/README.md` and `B-005` need status updated to `DONE`. |
| **B-007** (Accent tag contrast and size) | `TODO` | **OPEN** | `PostsList.razor:26`, `Blog.razor:79`, and `Bookings.razor:49` still use `text-accent bg-accent-dim` (measured mathematically: **4.31:1** light, **4.20:1** dark on `--bg-surface`, both below 4.5:1 AA). `Bookings.razor:49` still uses `text-[10px]`. Note: `ProjectsList.razor:31` (`text-accent bg-accent-dim`) and `CalendarEventProvider.cs:74,172-173` (`bg-accent/10 text-accent`) share the same contrast failure. |
| **B-009** (Offline status explanation on touch) | `IN PROGRESS` | **OPEN (not started in code + blocker found)** | `wwwroot/css/site.css:174-178` still reveals `.offline-status-tooltip` only on `:hover` and `:focus-visible`; `wwwroot/js/site.js:397-401` still runs `checkOfflineForUpdate()` / `repairOfflineCache()` immediately on click with no touch reveal. **New Must-Fix blocker (N-01):** `NavMenu.razor:23` omits `data-offline-tooltip`, so `site.js:106` never updates the visible tooltip text from its SSR "updating" copy. |
| **B-011** (Phone project in Playwright suite) | `TODO` | **OPEN** | `playwright.config.js:77-93` still defines only desktop projects (`chromium` = `Desktop Chrome`, `firefox` = `Desktop Firefox`, Windows `msedge` = `Desktop Chrome`). No phone/touch project exists. |
| **B-013** (Sideways scroll cue on wide tables/code blocks) | `TODO` | **OPEN** | `Styles/app.css:149-153` (`table { display: block; overflow-x: auto; }`) and `wwwroot/css/site.css:211-217` (`.code-wrapper pre { overflow-x: auto; }`) have no edge shadow or scroll hint; `wwwroot/js/code-features.js` adds no overflow cue. |
| **B-014** (Diagram widget height stability between steps) | `TODO` | **OPEN (root cause confirmed)** | `wwwroot/js/interactive-diagrams.js:865-867` calls `reserveStepHeight(state)` on line 866 **before** `state.steps.forEach(updateOverflowCues)` on line 867. `updateOverflowCues` (`:670`) sets `step.hint.hidden = !scrollable`, so `.diagram-scroll-hint` is hidden during `reserveStepHeight` measurement and unhidden afterward on scrollable steps, adding ~24–28px only to those steps. |
| **B-015** (Hide decorative marks & restore footer link contrast) | `TODO` | **OPEN** | `CatalogsList.razor:20` (`#`), `Bookings.razor:59` (`#`), and `Blog.razor:20` (`>>`) still lack `aria-hidden="true"`. `MainLayout.razor:40` still applies `opacity-75` to "Powered by BlazorStatic" (**3.14:1** light / **3.95:1** dark, failing 4.5:1 AA). |

---

## 2. New UI/UX & Accessibility Findings (Outside `B-001`..`B-035`)

### Must fix

#### N-01. Offline tooltip text never updates in production (selector mismatch)
- **Severity:** Must fix
- **Evidence:** `Components/Layout/NavMenu.razor:23` vs `wwwroot/js/site.js:106-107`
  - `NavMenu.razor:23` renders `<span id="offline-status-tooltip" class="offline-status-tooltip" role="tooltip">` without `data-offline-tooltip`.
  - `site.js:106` queries `badge.querySelector('[data-offline-tooltip]')`, which always returns `null` in production (Jest tests in `offline-status.test.js:18` and `offline-lifecycle.test.js:102` include the attribute in their mock DOM, masking the bug).
  - Result: the visible tooltip stays permanently stuck on the SSR `"updating"` message even when the badge is `ready`, `error`, or `unsupported`, contradicting `aria-label` (WCAG 2.5.3) and blocking B-009.
- **Minimal fix:** Add `data-offline-tooltip` to `<span id="offline-status-tooltip" data-offline-tooltip class="offline-status-tooltip" role="tooltip">` in `Components/Layout/NavMenu.razor:23` (or fall back to `badge.querySelector('#offline-status-tooltip')` in `site.js:106`).

#### N-02. Calendar month navigation buttons lack accessible names and `type="button"`
- **Severity:** Must fix
- **Evidence:** `Components/Pages/Calendar.razor:53-62` and `Components/Pages/Calendar.razor:69-78`
  - Both icon-only `<button onclick="changeMonth(-1)">` and `<button onclick="changeMonth(1)">` omit `aria-label` and `type="button"`, and their `<svg>` icons omit `aria-hidden="true"`. Screen readers announce them as unlabeled buttons (WCAG 4.1.2 Name, Role, Value).
- **Minimal fix:** Add `type="button" aria-label="Previous month"` on line 53, `type="button" aria-label="Next month"` on line 69, and `aria-hidden="true"` on both `<svg>` elements (`:55`, `:71`).

#### N-03. Showcase project action links lose their accessible names on mobile viewports
- **Severity:** Must fix
- **Evidence:** `Components/ProjectsList.razor:111-119` and `Components/ProjectsList.razor:124-132`
  - Both links wrap their text in `<span class="hidden sm:inline">Documentation</span>` and `<span class="hidden sm:inline">Repository</span>`. Below `640px`, `hidden` (`display: none`) removes the text from the accessibility tree, leaving icon-only `<a>` elements with no `aria-label` (WCAG 2.4.4 / 4.1.2).
- **Minimal fix:** Replace `hidden sm:inline` with `sr-only sm:not-sr-only` on lines 118 and 131, and add `aria-hidden="true"` to the SVGs on lines 113 and 126.

#### N-04. `CourseFilter` "Show All" button fails light-mode contrast (`2.42:1`) and filter chips lack `aria-pressed` / `type="button"`
- **Severity:** Must fix
- **Evidence:** `Components/CourseFilter.razor:11-20` and `wwwroot/js/course-filter.js:25-37`
  - Line 18 hardcodes `text-red-400` on `bg-red-500/10` (over `#ffffff` = **2.42:1 FAIL** in light mode; passes in dark mode at 6.29:1).
  - Lines 11 and 16 omit `type="button"`, and line 11 omits `aria-pressed="false"`. Unlike `calendar.js:252`, `course-filter.js:25-37` never updates `aria-pressed`, so assistive technology cannot report active course filters on `/` or `/faqs`.
- **Minimal fix:** Change `text-red-400` to `text-red-700 dark:text-red-400` on `CourseFilter.razor:18`; add `type="button"` to lines 11 and 16 and `aria-pressed="false"` to line 11; toggle `btn.setAttribute('aria-pressed', active ? 'true' : 'false')` in `course-filter.js:29`.

#### N-05. Static-build dead `@onclick:stopPropagation` and nested link inside `<summary>` on Showcase cards
- **Severity:** Must fix
- **Evidence:** `Components/ProjectsList.razor:18-35` (`@onclick:stopPropagation` at line 30)
  - BlazorStatic emits static HTML with no Blazor runtime (`ThemeSwitcher.razor:3` documents this constraint). `@onclick:stopPropagation` does nothing in the generated site, and placing interactive `<a>` tags inside `<summary>` violates HTML/ARIA disclosure semantics and causes unpredictable click/tap behavior (toggling the `<details>` card while navigating).
- **Minimal fix:** Move the tag links outside `<summary>` (either into a card header strip above `<details>` or inside the expanded body) and remove `@onclick:stopPropagation`.

---

### Should fix

#### N-06. Calendar desktop grid headers and event titles fail WCAG AA contrast (plus undefined `hover:text-accent-hover` class)
- **Severity:** Should fix
- **Evidence:**
  - `Components/Pages/Calendar.razor:96, 102`: `Sun` and `Sat` headers use `text-accent/70` on `bg-surface-hover` at 11px — **3.14:1** (light) and **2.58:1** (dark), both failing 4.5:1 AA.
  - `Services/CalendarEventProvider.cs:74, 127, 142, 158, 172-177`: light-mode event text colors over their 10%-tint surface backgrounds fall just below 4.5:1: `Deadline` (`text-orange-700`, **4.42:1**), `Progress` (`text-yellow-700`, **4.35:1**), `Defense` (`text-green-700`, **4.35:1**), `Holiday`/`Custom` (`text-accent`, **4.31:1** light / **4.20:1** dark). Desktop cells also add `opacity-90` (`Calendar.razor:153, 160`) and `text-[10px]` (`:132, :153, :160`, `calendar.js:163, 166`).
  - `Components/Pages/Calendar.razor:132`: uses `hover:text-accent-hover`, which is not defined in `Styles/app.css` or `wwwroot/css/site.css`.
- **Minimal fix:** Replace `text-accent/70` on `Calendar.razor:96, 102` with `text-accent`; upgrade light-mode event classes in `CalendarEventProvider.cs` to `text-orange-800`, `text-yellow-800`, `text-green-800` (matching `PostsList.razor:60-61`, which passes at 6.18–6.23:1); remove `opacity-90` and raise `text-[10px]` to `text-xs` (12px) on desktop/popover events; replace `hover:text-accent-hover` with `hover:underline`.

#### N-07. Dark-mode white text on `--accent` (`#ef4444`) fails 4.5:1 AA (`3.76:1`)
- **Severity:** Should fix
- **Evidence:** `wwwroot/css/site.css:14` (`--accent: #ef4444`) paired with `text-white` (`#ffffff`) = **3.76:1** (light mode `#cf222e` passes at **5.36:1**). Affected normal-text surfaces:
  - `Components/Layout/MainLayout.razor:9` (Skip to main content link, 14px bold)
  - `Components/Pages/Calendar.razor:124` (Today date badge, 14px bold)
  - `Components/Pages/Blog.razor:79`, `Components/ProjectsList.razor:31`, `Components/Pages/Bookings.razor:70` (hover pill/button states)
  - `Components/App.razor:84` (`selection:bg-accent selection:text-white`)
- **Minimal fix:** Use a darker red fill (e.g., `#dc2626` = 4.83:1 with white) for dark-mode white-on-accent surfaces, or use `text-bg-base` (`#0d1117` on `#ef4444` = **5.03:1**) for dark-mode filled accent pills/badges.

#### N-08. Empty-state messages fail WCAG AA contrast due to opacity dimming
- **Severity:** Should fix
- **Evidence:**
  - `Components/Pages/FAQs.razor:24`: `text-text-dim ... opacity-50` = **2.04:1** (light) / **2.40:1** (dark) FAIL.
  - `Components/Pages/Blog.razor:37`, `Components/Pages/Bookings.razor:24`, `Components/Pages/Projects.razor:32`: `text-text-dim ... opacity-75` = **3.14:1** (light) / **3.95:1** (dark) FAIL for 14px–18px text.
- **Minimal fix:** Remove `opacity-50` and `opacity-75` from these four empty-state containers (`text-text-dim` already passes AA at 5.25:1 light / 6.15:1 dark).

#### N-09. Duplicate `<header>` banner landmark, unlabeled `<nav>` landmarks, and mobile drawer / calendar popover dialog semantics
- **Severity:** Should fix
- **Evidence:**
  - `Components/Layout/MainLayout.razor:15`: empty `<header id=header> </header>` creates a second top-level banner landmark alongside `NavMenu.razor:6` `<header id="main-navbar">` (also unquoted `id=header`, `id=main`, `id=footer` on lines 15, 17, 21).
  - Unlabeled `<nav>` landmarks when multiple `<nav>` elements coexist on the same page: `NavMenu.razor:35` (main nav), `Blog.razor:227` (`#mobile-toc-content`), `Blog.razor:254` (`#toc-content`), and `FAQs.razor:45` (repeated once per course section).
  - `NavMenu.razor:110, 127, 156`: mobile menu trigger lacks `aria-expanded` / `aria-controls="mobile-menu-container"`, the drawer container lacks `role="dialog" aria-modal="true" aria-label="Navigation menu"` and focus management on open, and `#close-mobile-menu-button` (`:156`) lacks `type="button"`.
  - `Calendar.razor:64, 236-257` + `calendar.js:146-214`: `#month-label` has no `aria-live="polite"` when switching months, and `#calendar-popover` (`role="dialog" aria-modal="true"`) neither moves focus inside on open nor restores focus to the trigger button on close.
- **Minimal fix:** Change `<header id=header>` to `<div id="header">` (or render only when a banner exists); add `aria-label` to every `<nav>` (e.g., `"Main navigation"`, `"Table of contents"`, `"@group.Key questions"`); add `type="button"` to `#close-mobile-menu-button`, `aria-expanded`/`aria-controls` to `#toggle-button`, `aria-live="polite"` to `#month-label`, and focus/restore calls in `openEventPopoverFromData` / `closeEventPopover`.

#### N-10. Skipped heading levels (`<h1>` to `<h3>`) on card-grid pages
- **Severity:** Should fix
- **Evidence:** `Blog.razor:18` -> `PostsList.razor:34`, `Materials.razor:35` -> `PostsList.razor:34`, `Bookings.razor:12` -> `Bookings.razor:57`, `Projects.razor:54` -> `ProjectsList.razor:39`. Every card grid jumps from `<h1>` directly to `<h3>` with no `<h2>` (matches the 3 `skipped-heading` warnings noted in `impeccable-audit.md:46, 359`).
- **Minimal fix:** Change card titles in `PostsList.razor:34`, `Bookings.razor:57`, and `ProjectsList.razor:39` from `<h3>` to `<h2>` (keeping existing utility classes so visual size is unchanged), and `ProjectsList.razor:100` from `<h4>` to `<h3>`.

#### N-11. Undersized `10px` school-year label on Showcase cards
- **Severity:** Should fix
- **Evidence:** `Components/ProjectsList.razor:60` renders `<div class="flex items-center gap-2 text-[10px] text-text-dim font-mono shrink-0">` (10px, missed in the November audit because `/projects` was not in the 9-page sample).
- **Minimal fix:** Change `text-[10px]` to `text-xs` (12px).

#### N-12. Additional decorative ASCII marks and SVGs exposed to assistive technology (beyond B-015's 3 spans)
- **Severity:** Should fix
- **Evidence:** B-015 only lists `CatalogsList.razor:20`, `Bookings.razor:59`, and `Blog.razor:20`. Additional unhidden decorative marks and icons remain:
  - `Blog.razor:22` (`_`), `:219` (`>>`), `:220` (chevron SVG), `:244` (`&larr;`), `:265` (arrow SVG)
  - `Bookings.razor:13` (`./`), `Calendar.razor:15` (`./`), `:29` (SVG), `:249` (SVG), `FAQs.razor:14` (`./`), `:41` (`#`), `:47` (`>>`), `:73` (SVG)
  - `Materials.razor:18` (`./`), `:36` (`#`), `:51` (SVG), `Projects.razor:15` (`./`), `:45` (SVG), `:55` (`#`)
  - `ProjectsList.razor:41-42` (`#`), `:54` (`>`), `:70` (chevron SVG)
  - `PostsList.razor:101-104` (`$ ./read.sh _`)
- **Minimal fix:** Add `aria-hidden="true"` to all decorative prefix spans, terminal prompts, and icon SVGs listed above.

#### N-13. `href="javascript:void(0)"` on FAQ table-of-contents links
- **Severity:** Should fix
- **Evidence:** `Components/Pages/FAQs.razor:53` (`<a href="javascript:void(0)" data-faq-target="@SlugHelper.Slugify(...)">`). Breaks middle-click/copy-link, fails without JS, and triggers CSP script-URL restrictions.
- **Minimal fix:** Use `<button type="button" data-faq-target="..." class="text-left ...">` (or follow the `toc.js:111-112` pattern with `role="link" tabindex="0"`).

#### N-14. `target="_blank"` links missing `rel="noopener noreferrer"` and external-link indicator
- **Severity:** Should fix
- **Evidence:** `NavMenu.razor:43, 74, 171` (applies to `Grades` from `menu.json:38-43`), `MainLayout.razor:35, 41`, `Calendar.razor:152, 208`, and `wwwroot/js/calendar.js:162`. None set `rel="noopener noreferrer"`, and the `Grades` menu item gives no visual or screen-reader cue that it opens an external Google Apps Script app in a new tab.
- **Minimal fix:** Add `rel="@(item.Target == "_blank" ? "noopener noreferrer" : null)"` on `NavMenu.razor:43, 74, 171`, add `rel="noopener noreferrer"` on `MainLayout.razor:35, 41`, `Calendar.razor:152, 208`, and `el.rel = 'noopener noreferrer'` in `calendar.js:162`. Optionally add an external-link icon + `<span class="sr-only"> (opens in new tab)</span>` when `item.Target == "_blank"`.

---

### Nice to have

#### N-15. Invisible `#scroll-btn` remains keyboard-focusable when hidden
- **Severity:** Nice to have
- **Evidence:** `Components/Pages/Blog.razor:262-270` and `wwwroot/js/scroll-button.js:24-36` hide `#scroll-btn` with `opacity-0 pointer-events-none` (no `tabindex="-1"` or `inert`), and the `<button>` omits `type="button"`. Keyboard users can tab onto an invisible control.
- **Minimal fix:** Add `type="button" tabindex="-1"` initially on `Blog.razor:262`, and toggle `btn.tabIndex = 0` / `-1` (or `btn.hidden`) in `scroll-button.js:24-36`.

#### N-16. Copy code button lacks `type="button"`, `aria-hidden="true"` on SVG, and screen-reader confirmation
- **Severity:** Nice to have
- **Evidence:** `wwwroot/js/code-features.js:47-65` creates `<button class="copy-button">` without `btn.type = 'button'`, inserts `<svg>` without `aria-hidden="true"`, and signals copy success visually only (swapping icon).
- **Minimal fix:** Set `btn.type = 'button'`, add `aria-hidden="true"` to the SVG, and toggle `btn.ariaLabel = 'Copied'` (reverting to `'Copy code'` after 2s) or update a shared polite live region.

#### N-17. Undefined `animate-fade-in` utility class across 7 components
- **Severity:** Nice to have
- **Evidence:** `Blog.razor:57`, `Bookings.razor:8`, `Calendar.razor:10`, `FAQs.razor:9`, `Materials.razor:11`, `Projects.razor:8`, and `ProjectsList.razor:78` all apply `animate-fade-in`, which is not defined in `Styles/app.css` or `wwwroot/css/site.css` (Tailwind v4 has no built-in `animate-fade-in`).
- **Minimal fix:** Either remove the dead class or define `@keyframes fade-in` + `--animate-fade-in` in `Styles/app.css` (respecting the existing `prefers-reduced-motion` rule in `site.css:476-485`).

#### N-18. Browser-chrome `theme-color` tokens drift slightly from `--bg-base`
- **Severity:** Nice to have
- **Evidence:** `Models/SiteThemeRegistry.cs:26-27` and `wwwroot/js/theme.js:79` emit `theme-color` `#f8f9fa` (light) / `#111827` (dark), while `wwwroot/css/site.css:8, 47` sets `--bg-base` to `#0d1117` (dark) / `#ffffff` (light) and `wwwroot/site.webmanifest:20` sets `"theme_color": "#ef4444"`.
- **Minimal fix:** Align `SiteThemeRegistry.cs` `ThemeColor` values with `--bg-base` (`#ffffff` and `#0d1117`) so mobile browser chrome matches the fixed navbar seamlessly.

#### N-19. `text-justify` on Showcase project abstracts
- **Severity:** Nice to have
- **Evidence:** `Components/ProjectsList.razor:103` applies `text-justify` to `@project.Abstract`, which creates uneven word spacing ("rivers") on narrow phone columns and hurts readability for dyslexic readers.
- **Minimal fix:** Remove `text-justify` (default left-aligned).

---

## 3. Humanizer Copy & Consistency Audit

Overall assessment: `README.md` is already unusually crisp and direct — zero em dashes, zero chatbot residue, zero "not X but Y" staging, and zero inflated significance. The findings below are targeted copy polish, factual drift, and cross-page label consistency issues.

### Should fix

#### C-01. Stale factual claim in `README.md` contradicts open ticket `B-014`
- **Severity:** Should fix
- **Evidence:** `README.md:186` — *"The widget reserves one height for every step, so Previous and Next never move the page."*
- **Issue:** Currently false on mobile/scrollable diagrams because `reserveStepHeight` runs before `updateOverflowCues` (`interactive-diagrams.js:866-867`).
- **Minimal fix:** Fix `B-014` first, or qualify the sentence until `B-014` lands.

#### C-02. Boilerplate `"All rights reserved."` inside the student-facing home hero lead
- **Severity:** Should fix
- **Evidence:** `appsettings.json:10` and `Program.cs:301` (`WebsiteKeys.BlogLead`, rendered at `Components/Pages/Blog.razor:25`):
  > `"Ren's Courses is a headless Learning Management System designed for CS units I handle under the University of the Philippines Visayas, Division of Physical Sciences and Mathematics. All rights reserved."`
- **Issue:** Legal boilerplate belongs in the footer (`MainLayout.razor:33`), not the opening sentence students read on the home page.
- **Minimal fix:** Drop `All rights reserved.` from `BlogLead` (keep copyright/license in the footer and `LICENSE.md`).

### Nice to have

#### C-03. Blog vs. course terminology & capitalization drift in Razor UI copy
- **Severity:** Nice to have
- **Evidence:**
  - `Components/Pages/Blog.razor:50`: `"404 - Post not found"` — uses blog term `"Post"` instead of `"Material"` (everywhere else on the site says `"Materials"`).
  - `Components/Pages/Blog.razor:38`: `"No Materials available."` (title-cased `Materials`) vs `Bookings.razor:25` (`"No booking calendars available yet."`), `Materials.razor:64` (`"No materials found..."`), `Projects.razor:33` (`"No projects available."`), `FAQs.razor:24` (`"No FAQs available."`).
  - `Components/Pages/Materials.razor:41` and `Projects.razor:58`: `"Displaying @filteredPosts?.Count materials."` / `"Displaying @filteredPosts?.Count projects."` — unguarded plural (`"Displaying 1 materials."`).
  - `Components/Pages/Projects.razor:15` & `menu.json:10` call the section **`Showcase`**, while `Projects.razor:49, 70` say **`All Projects`** / **`View Other Projects`**.
- **Minimal fix:** Use `"404 - Material not found"`, lowercase `"No materials available."`, and handle singular/plural (`@(count == 1 ? "material" : "materials")`).

#### C-04. Wordy offline status tooltip copy on narrow mobile screens
- **Severity:** Nice to have
- **Evidence:** `wwwroot/js/site.js:48-65` (`OFFLINE_STATE_COPY`) and `NavMenu.razor:15, 24`. Every state repeats the 15-word preamble `"Offline Mode saves this site and its course files for use without internet, ..."` before stating the actual status, using stacked `..., but ..., so ...` clauses.
- **Minimal fix:** Lead with the actionable status (e.g., `"Offline copy ready. No action needed."`, `"Updating offline copy. Keep this page open."`, `"Offline update failed. Select to retry."`, `"Offline mode is unavailable in this browser."`).

#### C-05. Minor Humanizer tells & US/UK spelling mix in `README.md`
- **Severity:** Nice to have
- **Evidence:**
  - `README.md:309` (Grades Viewer — Frontend): Five consecutive verb-less fragments (`Light and dark theme synced with localStorage and the system preference. Inline form validation with live error messages. ARIA roles and live regions for screen readers. prefers-reduced-motion support. No external dependency beyond Google's google.script.run bridge.`) — Humanizer §2/§11 telegraphic fragment run.
  - `README.md:220-225`: Bold lead-in punctuation inconsistency (`- **Code blocks**` lacks a period while the next five bullets use `- **Explicit page breaks.**`, etc.; Humanizer §19).
  - `README.md:338`: `"Use the commands in TESTING.md to actually verify it."` — Humanizer §12 filler word `actually`.
  - `README.md:188, 192, 194, 361`: UK spellings (`colour`/`colours`, `programme`) mixed with US spellings (`organized` `:89`, `behavior` `:102, :214`, `UPV-colored` `:222`, `normalization` `:114`).
- **Minimal fix:** Join `:309` into two plain sentences, drop `actually` on `:338`, unify lead-in punctuation on `:220`, and pick one spelling convention (US or UK) consistently.

---

## 4. Grades Viewer Link & Navigation Consistency

- **Where linked:** `menu.json:38-43` defines `{ "name": "Grades", "link": "https://script.google.com/a/macros/up.edu.ph/s/AKfycbzDek55-JQ1pRgdjQsj8Xoe3CMA-LCwt4ARG3f7SCoskOwsVfIhY0ztXSLVLOfH0i_smw/exec", "icon": null, "target": "_blank" }`.
- **Desktop placement:** `NavMenu.razor:38` renders the first 3 `menu.json` items (`Home`, `Showcase`, `FAQs`) directly in the top bar; items 4–7 (`Materials`, `Bookings`, `Calendar`, `Grades`) live inside the `#desktop-dropdown-menu` ("More menu", `NavMenu.razor:53-87`). On mobile (`NavMenu.razor:166-177`), all 7 items render in a single flat list.
- **Consistency observations:**
  1. `README.md:79, 295` calls it **Grades Viewer**; `menu.json:39` calls it **Grades** (concise and appropriate for a nav bar).
  2. Unlike `Bookings` (`Bookings.razor:69`, which uses `rel="noopener noreferrer"` and an arrow icon) or `Submissions` (`Blog.razor:193-200`, which uses `rel="noopener noreferrer"` and an external-link icon), the `Grades` nav item sets `target="_blank"` with **no `rel="noopener noreferrer"`** and **no external-link icon/indicator** (covered in **N-14**).
  3. On desktop, `Materials` and `Calendar` (the two most frequent student destinations alongside `Home`) are tucked inside the "More menu" dropdown while `Showcase` and `FAQs` occupy top-level slots 2 and 3 — worth noting in `PRODUCT.md` as an intentional `menu.json` ordering choice or future IA refinement.

---

## 5. Exact Design Tokens & Architecture Reference (for `PRODUCT.md` & `DESIGN.md`)

### 5.1 Product Identity & Stack
- **Product:** Ren's Courses — static headless LMS for BS Computer Science courses at University of the Philippines Visayas, Division of Physical Sciences and Mathematics (UPV DPSM).
- **Stack:** .NET 9, Blazor (static SSR via BlazorStatic `v1.0.0-beta.17`, zero Blazor client runtime), Tailwind CSS v4 (`@tailwindcss/typography`), vanilla JS modules (`wwwroot/js/`), Prism.js (vendored local runtime + 23 languages), Mermaid.js (lazy-loaded local bundle on diagram pages), offline-first PWA service worker (`Offline/service-worker.template.js`).
- **Aesthetic mode:** `Read` + `Operate` (developer/terminal-inspired academic workspace — GitHub Dark Dimmed / GitHub Light surfaces, monospace structural headings with `./`, `#`, `>>` terminal motifs, crimson/neon-red accent).
- **Routes:** `/` (Home / latest materials + course filter), `/articles/{fileName}` (Material article + TOC + PDF download + submission menu + interactive diagrams), `/materials` & `/materials/{TagName}` (Course/topic catalog), `/calendar` (Semester schedule grid/agenda + holiday/event filters), `/bookings` (Consultation booking cards), `/faqs` (Per-course FAQ accordions + hash deep-linking), `/projects` & `/projects/{TagName}` (Student project showcase), plus external `Grades` link (`menu.json`).

### 5.2 Color Palette & Semantic Tokens (`wwwroot/css/site.css` & `Styles/app.css`)

| Semantic Token (`@theme`) | CSS Variable | Dark (`:root`, default) | Light (`[data-theme="light"]`) | Role |
| --- | --- | --- | --- | --- |
| `bg-bg-base` | `--bg-base` | `#0d1117` | `#ffffff` | Page canvas & navbar/footer background |
| `bg-surface` | `--bg-surface` | `#161b22` | `#f6f8fa` | Cards, panels, tooltips, diagram frame |
| `bg-surface-hover` | `--surface-hover` | `#21262d` | `#eaeef2` | Hover surfaces, calendar day headers |
| `border-border-muted` | `--border-muted` | `#30363d` | `#d0d7de` | Hairline 1px borders & dividers |
| `text-text-main` | `--text-main` | `#c9d1d9` | `#1f2328` | Primary headings & body text |
| `text-text-dim` | `--text-dim` | `#8b949e` | `#656d76` | Secondary text, metadata, inactive nav |
| `text-accent` / `bg-accent` | `--accent` | `#ef4444` | `#cf222e` | Brand accent, links, active states, focus ring |
| `bg-accent-dim` | `--accent-dim` | `rgba(239, 68, 68, 0.1)` | `rgba(207, 34, 46, 0.1)` | Active chips, inline code, course tag fill |
| `text-offline-ready` | `--offline-ready` | `#3fb950` | `#1a7f37` | Offline badge ready state |
| `text-offline-updating` | `--offline-updating` | `#d29922` | `#9a6700` | Offline badge updating state |
| `text-offline-error` | `--offline-error` | `#f85149` | `#cf222e` | Offline badge error/unsupported state |

**Codebox tokens (`site.css:22-30, 62-73`):**
- Dark: `--code-bg: #010409`, `--code-border: #30363d`, `--label-bg: #161b22`, `--label-text: #8b949e`, `--btn-bg: rgba(255, 255, 255, 0.05)`, `--btn-border: #30363d`, `--btn-hover-bg: #21262d`, `--btn-hover-text: #f0f6fc`, `--copy-success: #238636`.
- Light: `--code-bg: #fafafa`, `--code-border: #d0d7de`, `--label-bg: #ffffff`, `--label-text: #57606a`, `--btn-bg: #ffffff`, `--btn-border: #d0d7de`, `--btn-hover-bg: #0969da`, `--btn-hover-text: #ffffff`, `--copy-success: #1a7f37`.

**Scrollbar tokens (`site.css:36-40, 79-81`):**
- `--scrollbar-size: 10px`, `--scrollbar-size-slim: 6px`, `--scrollbar-rail: var(--border-muted)`.
- Dark: `--scrollbar-thumb: #4a525b`, `--scrollbar-thumb-hover: #6e7681`.
- Light: `--scrollbar-thumb: #b9c1c9`, `--scrollbar-thumb-hover: #7d868f`.

**Theme Registry (`Models/SiteThemeRegistry.cs:24-28`):**
- `light`: Mermaid `default`, `ThemeColor: #f8f9fa`, `ShadowFlood: #000000`.
- `dark` (`RootDefault`): Mermaid `dark`, `ThemeColor: #111827`, `ShadowFlood: #FFFFFF`.
- Persisted in `localStorage['user-theme']`; follows `prefers-color-scheme` when unset; swaps `#prism-theme-link` (`css/prism-dark.css` / `css/prism-light.css`) and `<meta name="theme-color">`.

### 5.3 Typography (`Styles/app.css:5-58`)
- **Sans (`--font-sans`):** `"Inter", "system-ui", "sans-serif"` — self-hosted `.woff2` weights `400`, `500`, `600`, `700` (`wwwroot/fonts/inter-*.woff2`, `font-display: swap`). Used for body copy, leads, and prose.
- **Mono (`--font-mono`):** `"JetBrains Mono", "Fira Code", "Consolas", "monospace"` — self-hosted `.woff2` weights `400`, `500` (`wwwroot/fonts/jetbrains-mono-*.woff2`, `font-display: swap`). Used for page `<h1>` titles, section headings, code, tags, filter chips, TOC, calendar headers, and footer credits.
- **Scale highlights:**
  - Home hero `<h1>`: `text-3xl` (30px) -> `sm:text-6xl` (60px) `font-mono font-extrabold`.
  - Page `<h1>`: `text-3xl` (30px) -> `sm:text-5xl` (48px) `font-mono font-bold`.
  - Prose body: 16px (`1rem`), max measure `65ch`; prose tables 14px (`0.875rem`) with `1em` inline code (`site.css:284-286`).
  - UI chips/tags/meta: `text-xs` (12px) or `text-sm` (14px); avoid `text-[10px]` (flagged in `B-007`, `N-06`, `N-11`).

### 5.4 Radii, Borders & Elevation
- **Border style:** `1px solid var(--border-muted)` (`border-border-muted`) across cards, navbar, footer, code blocks, diagrams, popovers, and accordions.
- **Radii:** `rounded` (`0.25rem` / 4px) for inline code, chips, buttons, tags; `rounded-md` (`0.375rem` / 6px) for `.code-wrapper`, `.copy-button`, `.offline-status-control`, `.offline-status-tooltip`, menu buttons; `rounded-lg` (`0.5rem` / 8px) for cards, modals/popovers, TOC accordion, diagram container; `rounded-full` for `#scroll-btn` and calendar today indicator.
- **Section divider:** `h-px bg-gradient-to-r from-transparent via-accent/50 to-transparent`.
- **Hover elevation:** Cards use `hover:border-accent/50 hover:shadow-lg hover:shadow-accent/15` (and `hover:-translate-y-1` on `PostsList.razor:16`).

### 5.5 Breakpoints & Layout Architecture
Uses standard Tailwind CSS v4 breakpoints (`sm: 640px`, `md: 768px`, `lg: 1024px`, `xl: 1280px`):
- **Global shell (`MainLayout.razor`, `NavMenu.razor`):** Fixed top navbar `h-16` (64px) with rAF hide-on-scroll-down / reveal-on-scroll-up + 64px spacer; `<main>` centered `max-w-5xl` (`1024px`) with `px-4 sm:px-6 xl:px-0`; sticky-bottom footer `mt-16`.
- **Navigation switch (`sm: 640px`):** `< 640px` shows hamburger `#toggle-button` opening full-screen `#mobile-menu-container` drawer; `>= 640px` shows 3 inline links + `#desktop-dropdown-btn` ("More menu") + `.theme-toggle-btn`.
- **Card grids:** `PostGrid` uses `grid-cols-1 sm:grid-cols-2` (`PostsList`) or vertical `Stack` (`ProjectsList`); `CatalogsList` uses `grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4`; `Bookings` uses `grid-cols-1 md:grid-cols-2 lg:grid-cols-3`.
- **Calendar switch (`md: 768px`):** `< 768px` renders vertical agenda list (`md:hidden`); `>= 768px` renders 7-column month grid (`hidden md:grid`) inside `max-w-[1400px]` with 3 visible events per cell + fixed `#calendar-popover` for overflow.
- **Article & TOC switch (`xl: 1280px`):** `< 1280px` renders single column with collapsible `<details>` mobile TOC (`xl:hidden`); `>= 1280px` renders symmetric 3-column grid `xl:grid-cols-[1fr_minmax(auto,65ch)_1fr]` (`max-w-[1920px]`) keeping the `65ch` prose dead-center with sticky right TOC sidebar (`#toc-content`).

### 5.6 Focus, Motion & Accessibility Infrastructure
- **Focus ring (`site.css:467-471`):** Global `:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; border-radius: 2px; }`.
- **Reduced motion (`site.css:186-190, 476-485`):** Global `@media (prefers-reduced-motion: reduce)` collapses all animation/transition durations to `0.01ms` and disables smooth scroll; offline spinner explicitly sets `animation: none`.
- **Forced colors (`site.css:651-655`):** Scrollbar thumb falls back to `ButtonBorder`.
- **Anchor scroll offset (`Styles/app.css:138-142`, `toc.js:12`):** `scroll-margin-top: 5rem` (80px) paired with `TOC_NAV_OFFSET = 80` to clear the 64px fixed navbar.
- **Interactive diagrams (`InteractiveDiagram.razor`, `site.css:490-550`, `interactive-diagrams.js`):** 14px minimum label floor, 3 layout modes (`fit`, `narrow`, `pan`), `data-overflow-left` / `data-overflow-right` inset shadows, `aria-live="polite"` step counter, and sentinel-color CSS-variable theme repainting.
