# Testing

This file is the runbook for every gate in this repository. Read it before you run a suite. Each section gives the command to run, the count you should expect, and the false alarms that a full parallel run produces under load.

The project has six gates, plus the Windows Edge offline check. Five of them run in GitHub CI (four in `build-and-publish.yml`: JS, .NET, Python, and conflict markers, and all five including the task-board validator in `ci-verify.yml`). The Playwright suites do not, so you must run them yourself before you ship or present.

## Prerequisites

- .NET 9 SDK.
- Node.js. CI pins version 26.1.0.
- Python 3.12.
- A recursive submodule checkout. PDF generation reads `Dependencies/RensMarkdownTemplates`.

Clone the repository with `git clone --recurse-submodules`. In an existing checkout, run `git submodule update --init --recursive` instead.

The public repository does not track the course materials. The workflow clones the private material depot into `Content` before it runs the .NET gate. To run the content-hygiene tests locally, remove `Content/.gitkeep`, clone the depot into `Content`, then run `git restore -- Content/.gitkeep`. The Quick Start in [README.md](./README.md) gives the commands. A contributor without depot access does not need it for the fixture workflow below.

## Gates at a Glance

| Gate | Command | Count | Runs in CI |
|---|---|---|---|
| JS | `npm test` | 18 suites, 406 tests | Yes |
| .NET | `dotnet test tests/Ren.Courses.Tests/Ren.Courses.Tests.csproj` | 523 tests (517 passing, 6 skipped without depot) | Yes |
| Python | `python -B -m unittest discover -s .github/utils -p "test_*.py"` | 109 tests | Yes |
| Task board | `python -B tasks/validate_board.py && python -B -m unittest tasks/test_validate_board.py` | 16 tests (78 records) | Yes (`ci-verify.yml`) |
| Conflict markers | `bash .github/utils/check_conflict_markers.sh` | 0 markers | Yes |
| End-to-end | `npm run test:e2e` | 385 tests | No |
| Edge offline | `npx playwright test tests/e2e/edge-cases.spec.js --project=msedge --workers=1` | 26 tests | No |

The JS gate runs 18 suites (406 tests), the .NET gate runs 523 tests (517 passing and 6 material-depot tests skipped when the private depot is absent), the Python gate runs 109 tests in `.github/utils/`, and the task-board gate validates 78 records alongside 16 tests in `tasks/test_validate_board.py`. The end-to-end count (385 tests) reflects the 2026-12-12 baseline across `chromium`, `firefox`, and `mobile-chromium`, and the Edge offline count remains from 2026-09-12 at commit `f595f1b`.

## .NET (xUnit)

The tests live in `tests/Ren.Courses.Tests/`. The project uses xUnit with Moq and bUnit.

A Blazor process can hold a file lock and fail the build. Release the lock first, in PowerShell:

```powershell
Get-Process | Where-Object { $_.ProcessName -like '*Blazor*' } | Stop-Process -Force
```

Then run the suite:

```bash
dotnet test tests/Ren.Courses.Tests/Ren.Courses.Tests.csproj
```

The five content-hygiene tests and the material-layout real-corpus lint read `Content/Materials`. A clone without the private material depot has no such folder, so those six tests skip with `MaterialDepotFact`. The workflow clones the depot before the .NET gate, and its guard fails earlier if the checkout is empty.

### Patterns to Keep

`TestEnvironment.cs` sets `STATIC_GEN_TIME`, `TERM_START`, `TERM_END`, and `ACTIVE_COURSES` before any test runs. Every test that reads build time or visibility must join that collection.

The frozen time is `2026-03-15T10:00:00Z`. That is 18:00 Philippine time.

`InternalsVisibleTo` gives the test project access to `internal` members. The testability helpers `BuildEvents()`, `CalculateFallbackHolidays()`, and `GetVisiblePosts(IEnumerable)` are `internal` on purpose. Do not widen them.

`PostGrid` renders through bUnit with `BunitContext.Render<PostGrid>()`. It needs no dependency injection. Every input arrives as a parameter.

Extract complex logic as an `internal static` method. A static method is testable without a container.

`EphemeralPost<T>` builds a Markdown fixture in memory. Declare the frontmatter and the body inline:

```csharp
var post = new EphemeralPost<CourseFrontMatter>(new CourseFrontMatter
{
    Title = "Test", Published = new DateTime(2026, 3, 1)
}, body: "## Content");
var fm = post.FrontMatter;   // deserialized
var md = post.RawMarkdown;   // "---\ntitle: Test\n..."
```

Most tests need no file on disk. Five fixture files are the exception. The suites depend on all five. `tests/fixtures/diagram-fixtures.js` and `tests/Ren.Courses.Tests/DiagramFixtures.cs` hold the shared diagram matrix that Jest and Playwright both read. `tests/fixtures/toc-fixtures.js` holds the article page that `toc.spec.js` serves. `tests/fixtures/table-code-fixtures.js` holds the table inline-code page that `table-code.spec.js` serves. `tests/fixtures/material-slugs.json` holds the shared slug table verified by both .NET and Python tests. No test may depend on a live material. [PLAYBOOK.md](./PLAYBOOK.md), section Test Fixtures, gives the rule and its guards.

## JS (Jest)

Jest tests the client scripts in `wwwroot/js/`. The suites live in `wwwroot/js/__tests__/`.

```bash
npm test                  # all suites
npx jest --watch          # watch mode
npx jest --coverage       # with coverage
```

### Covered Scripts

| Script | What the suite tests |
|---|---|
| `toc.js` | `replaceState` rather than `pushState` on click, no-href links, keyboard activation, the `hashchange` listener, scroll on load, the position spy, the zero-height guard, diagram heading exclusion, and the desktop sidebar follow |
| `faq.js` | `replaceState` on a quick-link click, `_openDetailsForHash`, and the `hashchange` listener |
| `calendar.js` | `filterCalendarMulti`, `toggleCalendarTag`, `clearCalendarFilter`, `initCalendarNav`, `changeMonth`, and the event popover |
| `course-filter.js` | `initCourseFilter` restore from `localStorage`, `toggleCourseFilter`, and `clearCourseFilter` |
| `code-features.js` | Wrapping, the double-wrap guard, language labels, the copy button, and mobile horizontal-overflow cues and touch-target guards (`mobile-ergonomics.test.js`) |
| `interactive-diagrams.js` | Lazy Mermaid loading, fit and narrow and pan selection, the 14px label floor, direction rewriting, height reservation, overflow cues, resize, theme handling, both fallback paths, and manual step navigation |
| `keepandroidopen-banner.js` | Self-hosted banner script loading from `site.js`, `document.baseURI` resolution, offline and duplicate guards, and zero third-party network calls |
| `offline-tooltip.js` | Offline status tooltip toggle, dismissal, and accessibility state, through `offline-status.test.js` |
| `scroll-button.js` | The click scrolls to the top, and the absent button is a no-op |
| `scrollbars.js` | Custom scrollbar drag state and duplicate-listener guards, through `scrollbars.test.js` |
| `showcase-filter.js` | Multi-select School Year and Course chip filtering, live cross-filtered counts, empty state, reset, collapse/expand all, `data-initial-course` deep links, and idempotent init |
| `submission-menu.js` | Dropdown state, outside-click dismissal, Escape, and idempotent setup |
| `theme.js` | `switchPrismTheme` across all 17 themes, `data-theme`, `data-color-scheme`, `localStorage` and restricted-storage guards, the `theme-color` meta tag, desktop and mobile Palette popover sync (toggle, keyboard navigation, Escape and click-outside dismissal, plus legacy select compatibility), legacy `dark`/`light` migration, the `rens-courses-dark` default fallback, and WCAG AA contrast checks across all 17 themes (`theme-contrast.test.js`) |
| `site.js` | Offline status and lifecycle (`offline-status.test.js`, `offline-lifecycle.test.js`), plus skip-to-main focus handling (`skip-to-main.test.js`) |
| `Offline/service-worker.template.js` | Snapshot install, incremental update copy, validation, repair, and navigation fallback, through `service-worker.test.js` |

`wwwroot/js/__tests__/setup.js` applies the `innerText` polyfill and the `IntersectionObserver` stub before every suite.

### Patterns to Keep

`window.location.hash` is not configurable in jsdom. Call `history.pushState` to set the hash before you install a mock. Use `Object.getPrototypeOf(window.history).pushState.call(...)` to bypass an active spy when the test needs a real URL change.

Each suite reads its script from disk and runs it with `new Function(source)()`. The script therefore executes in global scope. That is what publishes `window.generateTOC` and its siblings.

## Python (unittest)

The `.github/utils/` Python suite has 109 tests across five modules. `generate_feed.py` builds umbrella and component RSS 2.0 feeds at build time, covering active-tag filtering, deterministic tie-breaking, GUID invariance, date parsing, term boundaries, showcase mode, drafts, and nested materials. `should_build.py` decides whether a dispatch or scheduled run needs a full build, covering depot commits, releases, drafts, missing metadata, stale deploy branches, and the PHT midnight rule. `check_content.sh`, `check_pdf_generation.py`, and `check_conflict_markers.sh` verify depot content, PDF build logs, and merge conflict scanning. [PLAYBOOK.md](./PLAYBOOK.md), section Deployment Trigger, gives the fastcron setup.

```bash
python -B -m unittest discover -s .github/utils -p "test_*.py" -v
```

## End-to-End (Playwright)

Playwright runs against two pre-built fixture sites. A lightweight file server serves the absolute fixture. The suite covers every major user flow.

No test reads a live material. The site generator builds the fixture content from `tests/fixtures/site/Content`. It writes `output-e2e/` with an absolute ContentPath and `output-e2e-relative/` with a relative one. The suite never reads `output/`, which holds the production site. [PLAYBOOK.md](./PLAYBOOK.md), section Test Fixtures, gives the rule and its guards.

CI does not run this suite. The Playwright run takes too long for a GitHub runner, so CI runs the JS, .NET, Python, and conflict-marker gates instead (plus the task-board validator in `ci-verify.yml`). Treat the end-to-end suite as the release gate you run locally.

### Building the Fixture Site

Build both fixture sites first. The suite reads `output-e2e/` and `output-e2e-relative/` and does not create either.

```bash
npm run build:e2e-site
npm run build:e2e-relative
```

The script is `tests/fixtures/site/build.js`. It sets `SITE_PROFILE=e2e` or `SITE_PROFILE=e2e-relative` and a fixed environment:

| Variable | Value |
|---|---|
| `ASPNETCORE_ENVIRONMENT` | `Production` |
| `ASPNETCORE_URLS` | `http://127.0.0.1:0`, so Kestrel binds a free loopback port |
| `STATIC_GEN_TIME` | `2026-09-15T02:00:00Z` |
| `TERM_START`, `TERM_END` | `2026-08-01`, `2026-12-31` |
| `ACTIVE_COURSES` | `fixture-course-a,fixture-course-b` |
| `SHOWCASE_MODE` | `false`, so the real visibility rules run |

`ASPNETCORE_URLS` uses port 0. Kestrel binds a free loopback port, and the build log prints the chosen port on the `Now listening on:` line. BlazorStatic fetches every page from the address the host binds, so the host must listen. A fixed port makes two builds clash.

### Two Builds at Once

Two builds may run at the same time on one machine, even from two worktrees. Port 0 gives each build its own free port, so they do not clash.

Start each build in its own worktree:

```bash
npm run build:e2e-site
```

Each build writes `output-e2e/` in its own worktree. Both outputs equal the output of a single build.

Do not set `ASPNETCORE_URLS` by hand. Port 0 keeps the choice safe. A port you pick can be taken before Kestrel binds it.

PDF generation reads its Tectonic cache under `Dependencies/RensMarkdownTemplates/artifacts/tectonic-cache`. Set `PDF_TECTONIC_ONLY_CACHED=1` and `PDF_TECTONIC_CACHE_DIR` to a complete shared cache to generate a PDF with no request to the bundle host. A cold or incomplete cache fails and names the missing resource. Both settings default to the old behavior.

Port 8081 belongs to the Playwright server. The builds do not touch it.

`tests/fixtures/site/Content/Materials` holds four flat materials and one nested material. The nested file sits at `fixture-course-a/fixture-lab-nested/fixture-course-a-lab-nested.md`, and its image sits in a `media` folder beside it. Two flat materials carry a status badge that is not future. `fixture-course-a-expired.md` is expired. `fixture-course-a-due-today.md` is due on the frozen build day. Both declare `downloadLink`, so the build generates no PDF for them.

`SITE_PROFILE=e2e` selects `SiteLayout.EndToEndFixture` in `Program.cs`. That layout keeps every generated path apart from production: the content root, the output folder, the PDF cache in `artifacts/e2e-site`, and the generated PDFs. The PDF cache prunes every slug it does not see, so a shared cache would delete the production PDFs.

The first build links `artifacts/e2e-site/pdf-toolchain` to the pinned toolchain in `artifacts/pdf-toolchain`. Without a production toolchain, the build downloads one.

`SITE_PROFILE=e2e-relative` selects `SiteLayout.RelativeFixture`. Both `npm run build:e2e-site` and `npm run build:e2e-relative` work in a fresh clone with no private depot checkout in `Content/` (only `.gitkeep`), and neither reads private content. The relative profile reads the fixture content strictly through the staged `bin/Release/net9.0/Content` copy. During `UseBlazorStaticGenerator`, `Program.cs` temporarily sets the working directory to `AppContext.BaseDirectory` for `RelativeFixture` so BlazorStatic's `PhysicalFileProvider` resolves every relative `Content/*` path under `bin/` instead of the repo-root `Content/` folder, then restores the working directory immediately afterward. It writes `output-e2e-relative/` and uses `artifacts/e2e-site-relative` for the PDF cache and toolchain. The relative build deletes that bin content folder after the app exits. The normal fixture build deletes it before the run, and the production build copies the depot checkout under `Content/` into it. A later production build in the same worktree therefore cannot read fixture files.

`relative-materials.spec.js` serves the relative output under `/` and `/Ren-s-Courses/` from its own Node server. The server rewrites `<base href="/">` to the prefix for HTML responses. The GitHub Pages workflow sets the base in `App.razor` before the build. This test exercises relative URL resolution under both bases, not the build-time base edit. The server listens on an OS-assigned loopback port, logs it, and closes in `afterAll`. It must not use 5000 or 8081. The first full run failed two Chromium worker checks while the server sent `Cache-Control: no-store`. Commit `f81583a` removed that header and set `Content-Length`. The reruns passed. The cause is inferred, not proven. A controlled comparison was not run. Do not send `Cache-Control: no-store`.

Rebuild after you change a fixture Markdown file, a Razor component, a stylesheet, or a script. The suite serves whatever the two output folders hold.

### Running the Suite

Install the browsers once:

```bash
npx playwright install --with-deps chromium
```

Then run the tests. `playwright.config.js` starts `npx serve output-e2e` on port 8081 for you. It does not use port 8080, where a leftover `serve output` would serve the production site.

```bash
npm run test:e2e                                 # Chromium, Firefox, and mobile Chromium
npx playwright test tests/e2e/home.spec.js       # one spec
npx playwright test --project=chromium           # one browser
npx playwright show-report                       # the HTML report
```

On Windows, run the Edge offline checks separately:

```bash
npx playwright test tests/e2e/edge-cases.spec.js --project=msedge --workers=1
```

Read the summary line for the result. A pipe into `tail` reports the exit code of `tail`, not of Playwright.

A full local run can show one or two Firefox failures. `playwright.config.js` uses two workers locally. Each browser context installs the service worker and pre-caches the whole site from one `npx serve` process. That contention times out a different Firefox test on each run. Re-run the failing spec alone before you call it a regression. It passes alone.

### Suite Coverage

| Spec file | What it covers |
|---|---|
| `home.spec.js` | `/`, the title, the glitch text, the lead, and the chip filter |
| `courses.spec.js` | `/courses`, `/courses/fixture-course-a`, and `/materials/fixture-course-a` parity: catalog cards, descriptions, prerequisites, material count, schedule/venue, cross-links, desktop 2-column vs. mobile single-column layout, zero horizontal overflow, and 44px mobile tap targets |
| `materials.spec.js` | `/materials`, `/materials/{tag}`, `/articles/{slug}`, the tag cloud, post cards, the generated and external download actions, code blocks, and the copy button |
| `nested-materials.spec.js` | The nested fixture: the flat article URL, the image beside the file, the generated PDF link, and the image entry in the offline manifest |
| `relative-materials.spec.js` | The fixture content built with a relative ContentPath, served under `/` and `/Ren-s-Courses/`: exact article URL, image natural width, linked PDF, and worker readiness |
| `faqs.spec.js` | `/faqs`, the sections, the chip filter, the accordion, hash deep-linking, and `hashchange` |
| `calendar.spec.js` | `/calendar`, month navigation, the tag filter, the popover, and the agenda label floor of 12px with a 4.5 to 1 contrast minimum at 360, 390, and 430px in both themes |
| `projects.spec.js` | `/projects`, `/projects/{tag}`, the tag cloud, and card expansion |
| `interactive-diagrams.spec.js` | In-memory fixtures on a synthetic route. Readable labels at 360px, 768px, and 1280px, layout selection, overflow cues, keyboard panning, stable widget height, and theme and resize safety |
| `table-code.spec.js` | An in-memory article on a synthetic route. Inline code in a table cell computes to 13px or more at 360px, 390px, and 430px. Paragraph inline code stays at 14px. The table stays inside its scroll box |
| `toc.spec.js` | An in-memory article on a synthetic route. The outline without diagram headings, click navigation, the article path in the URL, the highlight, the at-bottom rule, navbar clearance, hash load, the scroll spy after a click, the sidebar follow, in-body fragment links, a guard that no test requests an `/articles/` route, the full heading and 44px tap height of the mobile list at 375px, and the unchanged truncation of the desktop sidebar at 1440px |
| `badge-contrast.spec.js` | The status badge on material cards at 360px, 390px, and 430px with touch emulation. Expired, due today, and future measure at least 4.5 to 1 in the light and dark themes, on `/` and on a course page |
| `mobile.spec.js` | Phone viewport gates (`@mobile`): zero horizontal overflow across main routes (including `/courses/` and `/courses/fixture-course-a`), `hover: none` and `pointer: coarse` media queries, mobile menu with 44px Palette theme switcher, and 44px offline tooltip toggle |
| `navigation.spec.js` | Desktop navigation with 8 menu entries (3 top-level + 5 dropdown including Courses) and the scroll hide-and-show, plus the mobile overlay |
| `theme.spec.js` | The 17-theme Palette icon switcher (`#theme-switcher-btn`, 4 groups), `rens-courses-dark` default, `localStorage` persistence and legacy `light` migration, Prism CSS and `theme-color` sync, semantic token resolution, and 44px mobile switcher targets with zero horizontal overflow |
| `edge-cases.spec.js` | `/null`, missing articles, offline snapshots, repair, and every major route checked for JS errors |
| `fixture-site.spec.js` | Guards: the server under test is the fixture site, and it publishes no live article, course, or PDF |

## What CI Runs

`.github/workflows/ci-verify.yml` runs on pushes to `staging`, pull requests targeting `master` or `staging`, and manual dispatch. Its `verify` job checks out recursive submodules, runs `check_conflict_markers.sh`, installs Node dependencies with `npm ci`, runs the JS gate (`npm test`), builds the site in Release, runs the .NET gate, runs the `.github/utils/` Python suite, and runs `tasks/validate_board.py` plus `tasks/test_validate_board.py` without deploying.

`.github/workflows/build-and-publish.yml` runs on every push to `master`, on an hourly fastcron dispatch, and on the platform cron as a fallback. The order is:

1. Run the `check` job. It checks out the site and the depot, reads `build-metadata.txt` from `netlify-pages` and `gh-pages`, and prints `build=true` or `build=false`. A push or `mode=force` prints `build=true` without the comparison.
2. Stop when the check prints `build=false`. The heavy job does not start.
3. Check out the repository with recursive submodules.
4. Check out the private material depot into `Content`.
5. Check tracked text files in the repository and `Content` for unresolved merge conflict markers (`bash .github/utils/check_conflict_markers.sh .` and `bash .github/utils/check_conflict_markers.sh Content`).
6. Verify that `Content/Materials` holds a Markdown file.
7. Freeze a UTC timestamp into `STATIC_GEN_TIME`.
8. Restore the PDF toolchain cache and the generated PDF cache.
9. Run `npm ci`.
10. Run the JS gate.
11. Delete `Properties/launchSettings.json`, so no launch profile can force Development.
12. Run the .NET gate in Release.
13. Run the Python gate.
14. Generate the per-course RSS feeds.
15. Build for Netlify with `base href="/"`, verify zero unavailable PDFs (`.github/utils/check_pdf_generation.py`), then minify, stamp, finalize, and push to `netlify-pages`.
16. Build for GitHub Pages with `base href="/Ren-s-Courses/"`, verify zero unavailable PDFs, then repeat and push to `gh-pages`.

Step 6 fails the run when the depot checkout is empty. No build then reads an empty `Content`.

The stamp writes `Build Time` and `Depot Commit` into `build-metadata.txt`. The `check` job reads both lines on the next dispatch. `Depot Commit` is the depot HEAD at build time.

The RSS step must receive `ACTIVE_COURSES`. Without it the generator sees an empty active set and drops every tagged post.

## Build-Time Visibility Rules

A build hides most content by default. Know these rules before you decide that a page is broken.

`CourseContentProvider` publishes a material only when its `Published` date falls inside the `TERM_START` to `TERM_END` window. The date must also be no later than the frozen build time.

A tagged material is course-scoped. It needs at least one tag that matches `ACTIVE_COURSES`. An active course does not override the term window. Both checks must pass.

After the term ends, nothing is visible. A future release stays hidden until the frozen time reaches it.

`SHOWCASE_MODE=true` bypasses every rule above and hides drafts only.

Use `--no-launch-profile` for static generation. The launch profiles set `ASPNETCORE_ENVIRONMENT=Development` and start a persistent development server instead.

To preview the CI-equivalent visibility locally, set the frozen time yourself:

```bash
STATIC_GEN_TIME="2026-08-06T10:00:00Z" \
TERM_START="2026-08-01" \
TERM_END="2026-12-31" \
ACTIVE_COURSES="cmsc-124,cmsc-131" \
SHOWCASE_MODE=false \
ASPNETCORE_ENVIRONMENT=Production \
dotnet run --no-launch-profile --configuration Release
```

`TERM_START` and `TERM_END` are not optional. Without them the static constructor of `BuildTimeProvider` calls `ParseTermDate`, which throws `InvalidOperationException` (wrapped in `TypeInitializationException`), and the build exits 82.

## After a Change to `output/`

Run the offline finalizer after any command that changes `output/`. The production `dotnet run` does this for you. A later mutation does not. `npm run build:e2e-site` also finalizes `output-e2e/` for you.

```bash
dotnet run --no-build --project BlazorStaticMinimalBlog.csproj --configuration Release -- --finalize-offline
```

The final check belongs to a person, not to a suite. Install the deployed PWA in Edge. Load every generated route once while online. Close the app, reopen it offline, and open a generated PDF. Then test a failed deployment and a repaired update.
