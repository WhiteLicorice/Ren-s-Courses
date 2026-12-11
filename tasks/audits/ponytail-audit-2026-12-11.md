# Ponytail Code, Security, Architecture & Ticket Reconciliation Audit

- **Repository:** `WhiteLicorice/Ren-s-Courses`
- **Audited commit:** `04e2d00` (`master`, `Merge branch 'mermaid-opaque'`)
- **Baseline commit:** `c13f018` (prior audit date `2026-11-10`)
- **Audit date:** `2026-12-11`
- **Tracked files modified:** None (read-only audit)

## What this repo does

Ren's Courses is a static Blazor (.NET 9 + BlazorStatic) course site for university courses at UP Visayas. It pulls Markdown course materials from a private depot (`WhiteLicorice/RensMaterialDepot`), compiles them into static HTML pages and cached PDFs (via the `RensMarkdownTemplates` submodule), generates RSS feeds in Python, and ships an offline-first PWA service worker with a vanilla JavaScript UI layer.

**Load assumed:** One instructor publishes content via an hourly GitHub Actions workflow (triggered by `fastcron` or pushes to `master`), and dozens to hundreds of students read it—often on phones over mobile data or offline. The site is read-only with no user accounts, concurrent writes, or payment paths; the main risks are wrong visibility/calendar dates, broken client interactions, stale or unverified deploys, and supply-chain script execution.

**Local gate environment:** This sandbox has `node`, `npm`, and `python3` (without `python-frontmatter` or `node_modules` installed) and **no `.NET` SDK** (`dotnet` is absent). `python3 -B tasks/validate_board.py` passed (`Task board valid: 35 records.`). `npm test` and `python3 -m unittest` could not execute because `jest` and `frontmatter` are not installed in this sandbox; `Dependencies/RensMarkdownTemplates` is an uninitialized submodule (`-73177c3e`).

---

## Part 1: Ticket Reconciliation (`tasks/backlog/`, all 21 non-DONE tickets)

### A. `IN PROGRESS` tickets (`B-005`, `B-009`, `B-027`)

| Ticket | Board Status | Actual State at `04e2d00` | Evidence | Local Verification Without `.NET`? |
| --- | --- | --- | --- | --- |
| **B-005** | `IN PROGRESS` | **ALREADY DONE on `master`** | Commit `f4e2418` (`fix: make the calendar agenda labels readable`, 2026-11-11) updated `Components/Pages/Calendar.razor:211,218` from `text-[10px] opacity-75` to `text-xs text-text-main`, added 271 lines of E2E tests in `tests/e2e/calendar.spec.js` plus 2 fixture events, and updated `PLAYBOOK.md` and `TESTING.md`. Only the board row (`tasks/README.md:111`) and ticket file (`tasks/backlog/B-005-...md:3`) were never flipped to `DONE`. | Already merged; board-only update (`python3 -B tasks/validate_board.py`). |
| **B-009** | `IN PROGRESS` | **STILL OPEN** | `wwwroot/css/site.css:174-178` still reveals `.offline-status-tooltip` only on `:hover` and `:focus-visible`. No commit in `c13f018..04e2d00` touched this rule. | Partially (CSS edit is plain CSS; Playwright touch check needs built site via `dotnet` or static fixture). |
| **B-027** | `IN PROGRESS` | **STILL OPEN** | `.github/workflows/build-and-publish.yml:166-168` still caches site-root `artifacts/tectonic-cache` instead of `Dependencies/RensMarkdownTemplates/artifacts/tectonic-cache`. Notably, `PLAYBOOK.md:178` (updated in `45978cb`) already confirms that `Dependencies/RensMarkdownTemplates/artifacts/tectonic-cache` is the real path and site-root `artifacts/tectonic-cache` is not read. | Yes for workflow edit; verification requires a GitHub Actions run log (no local `dotnet` needed). |

### B. `TODO` and `BLOCKED` tickets (`B-002`..`B-034`)

| Ticket | Board Status | Actual State at `04e2d00` | Current Evidence on Disk | Local Verification Without `.NET`? |
| --- | --- | --- | --- | --- |
| **B-002** | `TODO` | **STILL OPEN** | `playwright.config.js:29-31` still sets `timeout: 60 * 1000` with comment *"B-002 owns the value, so keep it as it stands"*. | Needs Playwright + built fixture site (`dotnet` required for `build:e2e-site`). |
| **B-003** | `TODO` | **STILL OPEN** | Sub-44 px tap targets remain in `Components/InteractiveDiagram.razor:18,24`, `Components/CourseFilter.razor:12`, `Components/Pages/Calendar.razor:44`, `Components/Layout/NavMenu.razor:12`, `Components/Pages/Blog.razor:137`, `Components/Pages/Materials.razor:49,76`, `wwwroot/css/site.css:284`. | Needs `dotnet` + Playwright. |
| **B-007** | `TODO` | **STILL OPEN** | `Components/PostsList.razor:26`, `Components/Pages/Blog.razor:79`, and `Components/Pages/Bookings.razor:49` still use `text-accent bg-accent-dim`; `Bookings.razor:49` still uses `text-[10px]`. | Needs `dotnet` + Playwright. |
| **B-011** | `TODO` | **STILL OPEN** | `playwright.config.js:77-94` still defines only `chromium`, `firefox`, and Windows-only `msedge`, all using desktop device descriptors. | Needs `dotnet` (fixture site) + Playwright. |
| **B-013** | `TODO` | **STILL OPEN** | `Styles/app.css:148-153` and `wwwroot/css/site.css:211-217` have `overflow-x: auto` with no scroll-edge cue. | Needs `dotnet` (CSS/site build) + Playwright. |
| **B-014** | `TODO` | **STILL OPEN** | `wwwroot/js/interactive-diagrams.js:650-662` still runs `reserveStepHeight` once during init without handling post-font-load or per-step scroll-hint height differences. | Jest (`npm test`, Node-only) for unit repro; `dotnet` + Playwright for full E2E. |
| **B-015** | `TODO` | **STILL OPEN** | `Components/CatalogsList.razor:20`, `Components/Pages/Bookings.razor:59`, and `Components/Pages/Blog.razor:20` still lack `aria-hidden="true"`; `Components/Layout/MainLayout.razor:40` still has `opacity-75`. | Needs `dotnet test` (bUnit). |
| **B-022** | `TODO` | **STILL OPEN** | Cross-repo work in `WhiteLicorice/RensMarkdownTemplates`. Commits `4349d95`, `ef85f01`, and `494bb9c` bumped the pin to `v1.0.3` (`73177c3`) for offline Tectonic caching and opaque Mermaid labels, not a License page. | Needs `RensMarkdownTemplates` repo + `dotnet` + CLI PDF render. |
| **B-023** | `TODO` | **STILL OPEN** (depends on B-022) | Note: ticket's evidence table is slightly stale—`RensCourses` pin moved from `2d2b29e` to `73177c3` (`v1.0.3`), and `PLAYBOOK.md` no longer hardcodes `2d2b29e`. | Needs multi-repo git + `dotnet` + PDF render. |
| **B-024** | `BLOCKED` | **STILL BLOCKED** | Awaits owner decision on on-device SHA-256 verification. `Offline/service-worker.template.js:290-301` (`validateSnapshot`) still checks cache presence only. | Jest (`npm test`, Node-only) for SW unit tests; `dotnet` + Playwright for full offline E2E. |
| **B-025** | `TODO` | **PARTIALLY ADDRESSED; STILL OPEN** | `B-035` (`DONE`) satisfied Part 2 (offline Tectonic cache generation), but Part 1 remains open: `Program.cs:144-154` still catches all exceptions from `PdfGeneratorService.RunAsync` and logs a warning with exit 0, and `.github/workflows/build-and-publish.yml` does not fail on `unavailable > 0`. | Needs `dotnet test` + GitHub Actions. |
| **B-028** | `TODO` | **STILL OPEN** | `tests/fixtures/diagram-fixtures.js:329,332` still emit bare `<button>` elements without the production classes in `Components/InteractiveDiagram.razor:19,25`; `tests/Ren.Courses.Tests/BlogPageTests.cs:407` still compares only data-attribute hooks. | Needs `dotnet test` + Jest + Playwright. |
| **B-029** | `TODO` | **STILL OPEN** | `wwwroot/js/__tests__/interactive-diagrams.test.js:489-504` still asserts only the aggregate total `expect(announcements).toBe(3)` after three clicks and has no manual-scroll zero-mutation check. | **Yes — Node/Jest only (`npm test`)**, no `.NET` SDK needed. |
| **B-030** | `TODO` | **STILL OPEN** | `.github/utils/check_content.sh:6-14` still uses `set -eu` (no `pipefail`) and exits 0 if any single `*.md` file exists under `Content/Materials`. | **Yes — Bash only**, no `.NET` SDK needed. |
| **B-031** | `TODO` | **STILL OPEN** | `Services/MaterialLayout.cs:32-36,105` and `.github/utils/generate_feed.py:114-120` still keep raw edge hyphens, while `Services/MaterialLayout.cs:43-44` uses `PdfGeneratorService.MaterialSlugFor` (which trims edge hyphens); `generate_feed.py` still has no allowlist check. | Python half verifiable with Python `unittest`; C# half needs `dotnet test`. |
| **B-032** | `TODO` | **STILL OPEN** | `Program.cs:209-224` (`SiteLayout.RelativeFixture`) still sets `ContentRoot = "Content"`, causing `Program.cs:174` (`app.UseBlazorStaticGenerator`) to fail in a fresh clone with no depot checkout. | Needs `dotnet` (`npm run build:e2e-relative`). |
| **B-033** | `TODO` | **STILL OPEN** | Cross-repo change in `Dependencies/RensMarkdownTemplates/src/RensMarkdownTemplates/RensMarkdownTemplates.csproj` (`npm ci` without `--include=dev`). | Needs `RensMarkdownTemplates` repo + `dotnet` + `npm`. |
| **B-034** | `TODO` | **STILL OPEN** | `.github/workflows/build-and-publish.yml` has no git conflict-marker check before deploy. | **Yes — Bash/Git + GitHub Actions**, no `.NET` SDK needed. |

---

## Part 2: New Ponytail Audit Findings (at `04e2d00`, excluding `B-001`..`B-035`)

### Must fix

1. **Calendar renders a phantom prior month and wrong start date because it uses UTC `TermStart`/`TermEnd` instead of PHT** (`Components/Pages/Calendar.razor:19-21,266-269`, `ViewModels/CalendarViewModel.cs:84-92`, `Services/CalendarEventProvider.cs:28-39`, `Services/HolidaysProvider.cs:57-62`)
   - **What this is:** Commit `692db4e` converted `BuildTimeProvider.TermStart` and `TermEnd` from UTC to Philippine Time (PHT) in `CourseContentProvider` and `FAQContentProvider`, but left `Calendar.razor` and `CalendarEventProvider` reading raw UTC values.
   - **Problem:** With the production env vars `TERM_START="2026-08-01"` and `TERM_END="2026-12-31"` (`.github/workflows/build-and-publish.yml:28-29`), `BuildTimeProvider.TermStart` is `2026-07-31T16:00:00Z`. As a result, `Calendar.razor:19-21` tells students `"Displaying schedule for semester: Jul 31, 2026 to Dec 31, 2026."`, and `Calendar.razor:266-268` passes `2026-07-31` into `CalendarViewModel.GenerateMonthDates`, which adds an empty **July 2026** month before August. Meanwhile, `CalendarEventProvider.cs:28-39` passes UTC bounds into `HolidaysProvider.GetHolidaysForRange` (`h.Date >= start && h.Date <= end`), whose inclusive `<=` leaks the next day's holiday (e.g. `2027-01-01`) whenever `TermEnd` lands on `00:00:00`.
   - **Fix:** Expose `LocalTermStart` (PHT start date) and `LocalTermEnd` (exclusive PHT end instant) on `BuildTimeProvider`. Pass `LocalTermStart` and `LocalTermEnd.AddDays(-1)` to `Calendar.razor:19-21,266-268`, pass `LocalTermStart`/`LocalTermEnd` to `CalendarEventProvider.cs:28-29`, and change `h.Date <= end` to `h.Date < end` in `HolidaysProvider.cs:60`.
   - **If we skip it:** Every term starting on the 1st of a month displays the wrong start date and a phantom prior month on `/calendar/`.
   - **Verification:** Requires `.NET` SDK (`dotnet test`).

2. **RSS generator reads `published` and other frontmatter keys case-sensitively, silently dropping materials that the site and hourly gate publish** (`.github/utils/generate_feed.py:217-220,226,233,258,262`)
   - **What this is:** Commit `cf5ec74` fixed `.github/utils/should_build.py:69-72` to read `published` case-insensitively, and commit `5b51da6` fixed `generate_feed.py:107-112` (`is_draft`) to read `isDraft` case-insensitively, matching C#/YamlDotNet.
   - **Problem:** `.github/utils/generate_feed.py:217-220` still checks `if 'published' not in metadata:` and `metadata.get('published')`. A material with `Published: 2026-10-15` triggers a rebuild via `should_build.py` and appears on the website, yet `generate_feed.py` silently omits it from `feed.xml` and every `feed-<tag>.xml`. The same case-sensitivity affects `title`, `tags`, `subtitle`, and `lead` (lines 226, 233, 258, 262).
   - **Fix:** Normalize `metadata` keys to lowercase once per file (`lower_meta = {str(k).lower(): v for k, v in metadata.items()}`) and read all keys from `lower_meta`.
   - **If we skip it:** RSS subscribers miss materials whose frontmatter uses capitalized keys like `Published:` or `Tags:`.
   - **Verification:** Verifiable locally with Python 3 (`python3 -m unittest discover -s .github/utils -p "test_*.py" -v`, requires `python-frontmatter`; no `.NET` SDK needed).

3. **Calendar overflow popover cannot be dismissed by outside click or Escape because `initCalendarExpansion` is never called** (`wwwroot/js/calendar.js:285-302`, `wwwroot/js/site.js:7-19`)
   - **What this is:** `wwwroot/js/calendar.js:285-302` defines `window.initCalendarExpansion` to attach document-level outside-click and `Escape`-key close handlers for `#calendar-popover`.
   - **Problem:** `wwwroot/js/site.js:12` calls `window.initCalendarNav()` and never calls `window.initCalendarExpansion()`. A full-repo grep confirms zero callers anywhere (not even in tests). Opening a `+N more` cell popover on `/calendar/` leaves it stuck open on outside clicks and `Escape`, forcing users to hit the tiny 14×14 px `×` button (`Calendar.razor:245-252`).
   - **Fix:** Call `if (window.initCalendarExpansion) window.initCalendarExpansion();` in `wwwroot/js/site.js:12`, guard `initCalendarExpansion` against duplicate listener registration, and add a Jest test in `wwwroot/js/__tests__/calendar.test.js`.
   - **If we skip it:** Keyboard and touch users cannot dismiss the overflow popover via standard Escape or outside-tap gestures.
   - **Verification:** Verifiable locally with Node/Jest (`npm test`; no `.NET` SDK needed).

4. **Calendar course filtering breaks on mixed-case or uppercase course tags** (`wwwroot/js/calendar.js:10-13,39,263-264`, `Services/CalendarEventProvider.cs:107`)
   - **What this is:** `CalendarEventProvider.cs:107` emits `tag-{t.Replace(" ", "-")}` using the tag's original case, while `wwwroot/js/calendar.js:264` lowercases the selected tag (`var t = tag.toLowerCase()`).
   - **Problem:** `calendarEventMatchesTags` (`wwwroot/js/calendar.js:12-13`) and `updateCalendarDesktopOverflow` (line 39) compare tag classes with case-sensitive `classList.contains` / `Array.includes`. A material tagged `CMSC-124` renders class `tag-CMSC-124`, so clicking its filter chip searches for `tag-cmsc-124` and hides every event for that course. Every other filter (`BuildTimeProvider.IsCourseActive`, `course-filter.js`, `generate_feed.py`) is case-insensitive.
   - **Fix:** Emit lowercase tag classes in `CalendarEventProvider.cs:107` (`$"tag-{t.ToLowerInvariant().Replace(" ", "-")}"`) and compare lowercased class names in `calendar.js:12-13,39`.
   - **If we skip it:** Any course tag containing an uppercase letter makes the calendar filter show zero events.
   - **Verification:** JS side verifiable with Node/Jest (`npm test`); C# side requires `.NET` SDK (`dotnet test`).

5. **Third-party script loaded on every page without Subresource Integrity (SRI) or Content Security Policy** (`wwwroot/js/site.js:405-413`)
   - **What this is:** `loadAndroidBanner()` injects `<script async src="https://keepandroidopen.org/banner.js?id=header&hidebutton=off">` on every online page load.
   - **Problem:** There is no `integrity` attribute, no `crossOrigin`, and no CSP header (`netlify.toml`, `_headers`, or `<meta>`). If `keepandroidopen.org` is compromised, hijacked, or expires, arbitrary JavaScript runs in the course site's origin with full access to the DOM, `localStorage`, and the offline service worker's Cache Storage.
   - **Fix:** Replace the remote script with a self-hosted static banner (or a locally vendored, version-hashed script), or pin an SRI hash if the upstream asset is immutable.
   - **If we skip it:** Every student visiting the site trusts an unpinned external domain with full origin-level script execution.
   - **Verification:** Verifiable locally with Node/Jest (`npm test`; no `.NET` SDK needed).

### Should fix

6. **Hourly build gate ignores scheduled intraday FAQ releases** (`.github/utils/should_build.py:57-83`, `.github/workflows/build-and-publish.yml:107-112`, `Services/FAQContentProvider.cs:46-47`)
   - **What this is:** `FAQContentProvider.IsVisibleOutsideShowcase` hides FAQs with `fm.Published > localNow`, and `should_build.py` decides whether an hourly dispatch needs a rebuild.
   - **Problem:** `should_build.py` only scans `--materials-dir` (`Content/Materials`). An FAQ with an intraday `published` timestamp (e.g. `2026-10-05T14:00:00+08:00`) does not trigger a rebuild when its release time arrives and stays hidden until the next Philippine midnight (up to 23 hours late).
   - **Fix:** Allow multiple scan directories in `should_build.py` (or add `--faqs-dir Content/FAQs`) and pass `Content/FAQs` from `.github/workflows/build-and-publish.yml:107-112`.
   - **If we skip it:** Scheduled intraday FAQs publish up to a day late unless a depot commit happens first.
   - **Verification:** Verifiable locally with Python 3 (`unittest`; no `.NET` SDK needed).

7. **RSS generator writes unescaped tag names into XML and splits/overwrites tag feeds on case differences** (`.github/utils/generate_feed.py:153,278-286`)
   - **What this is:** `generate_feed.py:278-286` creates one `feed-{tag}.xml` per unique tag and interpolates `title_suffix=f"({tag})"` directly into `<title>Ren's Courses {title_suffix}</title>` at line 153.
   - **Problem:** `title_suffix` is not escaped with `html.escape`, so a tag containing `&` or `<` emits invalid XML. Also, `unique_tags` is case-sensitive while `get_active_courses()` (line 248) is case-insensitive: mixing `cmsc-124` and `CMSC-124` produces two partial feeds on Linux and silently overwrites one on case-insensitive filesystems.
   - **Fix:** Escape `title_suffix` with `html.escape` at line 153 and group tag feeds by `tag.lower()` at lines 278-286.
   - **If we skip it:** A mixed-case tag splits or clobbers its course RSS feed, and a special character breaks XML parsing.
   - **Verification:** Verifiable locally with Python 3 (`unittest`; no `.NET` SDK needed).

8. **Dead legacy `window.filterCalendar` function and unescaped `innerHTML` in `calendar.js`** (`wwwroot/js/calendar.js:61-95,237-240`)
   - **What this is:** `window.filterCalendar` (`calendar.js:61-95`) is the superseded single-tag calendar filter; `Calendar.razor` calls only `toggleCalendarTag` / `clearCalendarFilter` (`filterCalendarMulti`). Both functions also set `title.innerHTML` and `subtitle.innerHTML` directly from tag strings (lines 85-86, 237-239).
   - **Problem:** `filterCalendar` has zero production callers (only unit tests in `wwwroot/js/__tests__/calendar.test.js:43-97`), duplicating filter/header logic. Interpolating tag strings into `innerHTML` is also an unnecessary DOM injection sink.
   - **Fix:** Delete `window.filterCalendar` and its Jest block (-35 lines in `calendar.js`, -55 lines in `calendar.test.js`), and populate `#cal-title` / `#cal-subtitle` in `filterCalendarMulti` using `textContent` on child spans instead of `innerHTML`.
   - **If we skip it:** Dead code stays maintained in two places and raw `innerHTML` remains in the filter header.
   - **Verification:** Verifiable locally with Node/Jest (`npm test`; no `.NET` SDK needed).

9. **Footer copyright year uses wall-clock `DateTime.Now.Year` instead of `BuildTimeProvider.LocalNow.Year`** (`Components/Layout/MainLayout.razor:33`)
   - **What this is:** `MainLayout.razor:33` prints `© @DateTime.Now.Year` in the global footer.
   - **Problem:** The rest of the site freezes time via `BuildTimeProvider` (`STATIC_GEN_TIME` in PHT). Using `DateTime.Now.Year` makes frozen-time fixture builds drift across calendar years and shows the prior year on GitHub's UTC runner during 00:00–07:59 PHT on January 1.
   - **Fix:** Change `@DateTime.Now.Year` to `@BuildTimeProvider.LocalNow.Year`.
   - **If we skip it:** Static builds are not fully deterministic across year boundaries.
   - **Verification:** Requires `.NET` SDK (`dotnet test`).

### Nice to have

10. **Uncaught `decodeURIComponent` in `toc.js` aborts TOC ScrollSpy initialization on malformed URL hashes** (`wwwroot/js/toc.js:196`)
    - **What this is:** `scrollToHash()` runs synchronously inside `window.generateTOC()` and decodes `window.location.hash.slice(1)` without a `try/catch`.
    - **Problem:** Visiting an article with a malformed percent-escape in the hash (e.g. `#%E0%A4%A`) throws `URIError` at line 196, aborting `generateTOC()` before lines 239-247 attach the `scroll`/`hashchange` listeners.
    - **Fix:** Wrap `decodeURIComponent` in `try { ... } catch { return; }`.
    - **If we skip it:** A broken shared anchor link silently disables TOC ScrollSpy for that page load.
    - **Verification:** Verifiable locally with Node/Jest (`npm test`; no `.NET` SDK needed).

11. **Unguarded `localStorage` calls in theme boot script and `switchPrismTheme`** (`Components/App.razor:52`, `wwwroot/js/theme.js:54-56`)
    - **What this is:** `wwwroot/js/theme.js:84-88` guards `localStorage.getItem` with `try/catch`, but `App.razor:52` and `theme.js:54-56` do not.
    - **Problem:** In storage-restricted browser contexts where `localStorage` throws `SecurityError`, the boot script aborts before setting `data-theme` or Prism CSS, and `switchPrismTheme` throws before updating `theme-color`.
    - **Fix:** Wrap both `localStorage` accesses in `try { ... } catch {}`.
    - **If we skip it:** Theme initialization fails in privacy-locked or restricted iframe contexts.
    - **Verification:** `theme.js` via Node/Jest (`npm test`); `App.razor` via `.NET` SDK.

12. **Dead constant `WebsiteKeys.BlogPostStorageAddress` and unreachable `pub_date > end` branch** (`Program.cs:300`, `.github/utils/generate_feed.py:245-247`)
    - **What this is:** `Program.cs:300` defines `BlogPostStorageAddress = $"{GitHubRepo}/tree/main/Content/Blog"`, which has zero callers and references an obsolete branch (`main`) and folder (`Content/Blog`). In `generate_feed.py:245-247`, `if pub_date > end:` can never execute because `now >= end` returns at line 192 and `pub_date > now` continues at line 228.
    - **Problem:** Dead code that misleads readers about the repo structure and term-end exclusivity (`>` vs `>=`).
    - **Fix:** Delete `Program.cs:300` and remove `generate_feed.py:245-247`.
    - **If we skip it:** Minor dead code remains.
    - **Verification:** `generate_feed.py` via Python `unittest`; `Program.cs` via `dotnet test`.

---

## Verdict

Fix **#1** (calendar PHT term window & phantom July month), **#2** (case-insensitive RSS frontmatter keys), **#3** (unwired `initCalendarExpansion` popover close), and **#5** (unpinned third-party `keepandroidopen.org` script) first; also flip **B-005** to `DONE` on the task board and finish **B-027** so CI actually caches Tectonic.

## Lean

`-94` lines, `-0` dependencies possible (deleting dead `window.filterCalendar` + its tests, `BlogPostStorageAddress`, and unreachable `pub_date > end`).

## Not checked

- **Runtime test suites:** Could not run `dotnet test` (no `.NET` SDK in sandbox), `npm test` / Playwright (no `node_modules` installed), or Python `unittest` (`python-frontmatter` not installed). All findings were confirmed by direct source reads and full-tree greps.
- **Submodule internals:** `Dependencies/RensMarkdownTemplates` is uninitialized (`-73177c3e`), so generator C# files (`PdfGeneratorService.cs`, `ToolchainProvider.cs`, `RensMarkdownTemplates.csproj`) were not inspected directly.
- **Private depot content:** `Content/` is not populated in this public checkout (`Content/.gitkeep` only), so live course Markdown files were not scanned.
- **Interactive diagram layout internals:** `wwwroot/js/interactive-diagrams.js` was verified clean of removed Play/Speed hooks and checked at `reserveStepHeight`, but its full 1,155-line SVG measurement pipeline was not line-by-line audited beyond `B-014`/`B-028`/`B-029`.
