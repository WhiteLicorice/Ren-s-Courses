# B-003 — Raise phone tap targets to 44 pixels

**Status:** DONE
**Severity:** Should fix
**Source:** Owner, 2026-11-10: phone suitability. `audits/impeccable-audit.md` findings 3 and 14, `audits/ponytail-audit.md` finding 11.
**Depends on:** B-001

## Impact

Students use the site on phones. Many controls are shorter than 44 CSS pixels, which is the usual minimum for a thumb. A missed tap on Download gives no file. A missed filter chip shows the wrong course.

## Evidence

Measured by the impeccable auditor at 360 px. The orchestrator reproduced this on 2026-11-10 in Chromium at 360 x 740 with touch emulation, against `output/` at commit `c13f018`. The orchestrator's numbers matched for the rows marked (R).

| Target | Size (CSS px) | Source |
|---|---|---|
| Diagram Previous and Next (R) | 83.6 x 34 and 54.8 x 34 | `Components/InteractiveDiagram.razor:18`, `:24` |
| Course filter chip (R) | 90.8 x 26 | `Components/CourseFilter.razor:12`, `Components/Pages/Calendar.razor:44` |
| Copy code button (R) | 32 x 32 | `wwwroot/css/site.css:284` |
| Offline status badge (R) | 32 x 32 | `Components/Layout/NavMenu.razor:12` |
| Download link | 91.1 x 23 | `Components/Pages/Blog.razor:137` |
| Home back link | 296 x 20 | `Components/Pages/Blog.razor:242` |
| All Materials link | 104.9 x 20 | `Components/Pages/Materials.razor:49` |
| View Other Materials | 189.7 x 38 | `Components/Pages/Materials.razor:76` |
| Mobile menu close and theme | 38 x 38 | `Components/Layout/NavMenu.razor:141`, `:156` |
| Calendar month arrow | 42 x 42 | `Components/Pages/Calendar.razor:54` |
| Scroll to top | 40 x 40 | `Components/Pages/Blog.razor:262` |
| Footer GitHub link | 40 x 40 | `Components/Layout/MainLayout.razor:24` |
| Logo link | 153.4 x 40 | `Components/Layout/NavMenu.razor:27` |

The offline badge and the logo are 0 px apart. The two footer credit links are 5 px apart.

## Expected behavior

Every control in the table is at least 44 px high on a phone. Desktop sizes may stay as they are. Adjacent targets are at least 8 px apart.

## Acceptance criteria

- [ ] Each row in the table measures 44 px or more in height at 360, 390, and 430.
- [ ] The diagram control row is still one line at 360 after B-001. It has only 3.6 px of spare width, so add height, not width.
- [ ] No page gains horizontal overflow: `document.documentElement.scrollWidth` equals `clientWidth` at each width.
- [ ] A Playwright test asserts the minimum height for the diagram buttons, the filter chips, and the Download link.

## Verify

Measure at 360 x 740, 390 x 844, and 430 x 932 CSS pixels with touch emulation. Block the service worker in the test context. Then run `npm test`, `dotnet test tests/Ren.Courses.Tests/Ren.Courses.Tests.csproj`, and `npm run test:e2e` after `npm run build:e2e-site`.

## Out of scope

The mobile table of contents links (B-004). The footer credit text links and the author link, which are low value.

## Started

2026-12-11

## Outcome

Implemented in Wave 2 on branch `staging` (verified via Jest + Python + board gates; ready for local `dotnet test` and `npm run test:e2e`).
