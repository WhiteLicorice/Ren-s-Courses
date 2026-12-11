# Impeccable audit: phone screens and the diagram control row

Repository: `D:\Creative Corner\Projects\Software\RensCourses`, branch `master`, commit `c13f018`. The working tree was clean at the start and at the end. This audit changed no source file. It wrote this report and one scratch folder outside the repository.

Scope: the two scopes named in the brief. Scope 1 is suitability for phone screens. Scope 2 is the diagram widget after the removal of Play and Speed.

## Setup

### Context

The project has no `PRODUCT.md` and no `DESIGN.md`. The `impeccable context` command reported `NO_PRODUCT_MD` and `MANUAL_DETECTOR_REQUIRED`. The brief says not to create those files, not to run `/impeccable init`, and not to turn hooks on. I followed that instruction. The incumbent implementation is the design authority for this audit.

### Server and browser

- Served `output/` read-only with `npx serve@14 output --listen 8091 --no-clipboard`.
- Browser: Playwright 1.60.0 with Chromium 148.0.7778.96, headless.
- Each context used `serviceWorkers: 'block'`, `hasTouch: true`, and `isMobile: true`. The contrast pass used `deviceScaleFactor: 1`. The layout pass used `deviceScaleFactor: 2`.
- Widths: 360 x 740, 390 x 844, and 430 x 932 CSS pixels.
- The server was stopped after the measurements. Port 8091 is free.
- The offline badge showed state `error` at opacity 0.45 because the service worker was blocked. That is an artifact of the audit context, not a product state.

### Pages and runs

Nine pages were measured at three widths, for 27 layout runs:

- `/`
- `/materials/`
- `/materials/cmsc-124`
- `/calendar/`
- `/faqs/`
- `/bookings/`
- `/articles/cmsc-124-act3` (clean URL, the `.html` URL redirects to it)
- `/articles/cmsc-124-lab1`
- `/articles/cmsc-125-ps1`

The 27 layout runs produced 0 page errors. The contrast pass ran 9 pages in each theme at 390 x 844, with the theme set through `localStorage` and a reload so `theme.js` swapped the Prism stylesheet. The diagram pass ran the activity page at three widths.

### Detector

I ran the bundled detector with:

```
impeccable detect --json --viewport 390x844 <nine URLs>
```

The run produced 135 findings. The counts were 22 `low-contrast` warnings, 50 `undersized-ui-text` warnings, 7 `low-contrast` advisories, 3 `skipped-heading` warnings, 5 `overused-font` warnings, 45 `straggler` advisories, and 3 `unbalanced-heading` advisories. The detector ran in the light theme, which is the Chromium default. Its contrast findings match the measurements below. The `overused-font` and `skipped-heading` findings are outside the two scopes and are listed in Not checked.

### Method scores

| Dimension | Score | Note |
|---|---|---|
| Accessibility | 2 of 4 | Several WCAG AA contrast failures and many small touch targets. Body text, focus rings, live regions, and reduced motion are sound. |
| Performance | 3 of 4 | Source inspection only. Mermaid is lazily loaded, and no layout thrash was observed. No runtime profiling was done. |
| Theming | 3 of 4 | Tokens and the Prism swap work in both themes. A few literal Tailwind colors cause the contrast failures. |
| Responsive design | 2 of 4 | No page overflow and tables scroll inside their boxes. Small targets and 10px labels remain. |
| Implementation integrity | 3 of 4 | The site expresses one coherent product-specific system. The detector found no systemic drift inside the two scopes. |
| Total | 13 of 20 | Acceptable. |

### Summary of measured facts

- Page overflow: every page reports `scrollWidth` equal to `clientWidth` at 360, 390, and 430. No page has horizontal overflow.
- Body text is 16px. Code in a `pre` block is 14px. Table cells are 14px. Diagram labels are 16px computed and 14px painted. These values meet the 14px floor.
- Under 14px: calendar agenda labels at 10px, booking course tags at 10px, table inline code at 12.25px, and the TOC links, diagram step label, FAQ section label, and card metadata at 12px.
- Tables and code blocks scroll inside their own boxes. The widest hidden content is 264px in a 5 column table on the problem set page and 585px in a `pre` block on the lab page. Neither widens the page.
- The mobile navigation takes 2 taps to reach any top-level page. The hamburger is 44 x 44. The menu links are 306 x 52. The logo is a 1 tap route to Home.

### Scratch folder

Everything is in `C:\Users\Ren\AppData\Local\Temp\impeccable-audit-scratch`. The folder is not deleted. The orchestrator deletes it after it checks the evidence.

- `measure-layout.js`, `layout.json`: overflow, fonts, tables, nav, TOC, hover, and the first contrast pass.
- `measure-diagram.js`, `diagram.json`: control sizes, touch drag, step change, label sizes.
- `measure-contrast.js`, `contrast.json`: first contrast pass with canvas colour resolution.
- `measure-opacity-fonts.js`, `opacity-fonts.json`: final contrast pass with element opacity and every visible text size.
- `measure-targets2.js`, `targets2.json`: corrected tap targets with card overlays, closed details, and opacity 0 excluded.
- `simulate-removal.js`, `removal-sim.json`: control row before and after the Play and Speed removal in the live DOM.
- `probe-removal-failure.js`: markup-only removal failure.
- `probe-motion-widget2.js`: reduced motion, both widgets, all steps.
- `probe-widget-height.js`: per-step widget and stage heights.
- `probe-details.js`: TOC, scroll button, nav, author link, table and menu sizes.
- `probe-table-menu.js`: wide table and opened mobile menu.
- `probe-tables.js`: table and code scroll boxes on all pages.
- `probe-fonts2.js`: font sizes with closed details excluded.
- `probe-color.js`: one early colour probe.
- `detector.json`: the full detector output.

## Scope 1 findings

### 1. [P1] Calendar agenda labels are 10px and fail contrast in the light theme

**Where:** `/calendar/` at 360 x 740, 390 x 844, and 430 x 932. Source: `Components/Pages/Calendar.razor:211` and `Components/Pages/Calendar.razor:218`.

**Measured:** Each agenda event renders its type in `span.text-[10px].opacity-75.block`. The computed size is 10px. In the light theme the ratios are 2.88 to 1 for "Progress", 2.90 to 1 for "Defense", 3.14 to 1 for "Deadline", and 3.48 to 1 for "Release". The dark theme passes. The numbers come from `measure-opacity-fonts.js`. The detector independently reports 50 `undersized-ui-text` warnings across the run, most of them these 10px calendar labels.

**Problem:** On a phone the calendar is where a student checks deadlines. The only label that names the event type is 10px and washed out in the light theme. The title line is 12px.

**Fix:** Raise the label to 12px and remove `opacity-75`. If the event type must stay on a second line, use a `text-text-dim` token that meets 4.5 to 1 instead of a 75 percent opacity over the event tint.

**Status:** CONFIRMED.

### 2. [P1] Material status badges fail WCAG AA in both themes

**Where:** Home, `/materials/`, and `/materials/cmsc-124` at all three widths. Source: `Components/PostsList.razor:59` to `Components/PostsList.razor:61`.

**Measured:** The "Due" badge uses `bg-green-500/10 text-green-500`. On the light surface it is 1.91 to 1. The "Exp" badge uses `bg-red-500/10 text-red-500`. It is 3.10 to 1 in light and 4.21 to 1 in dark. The numbers come from `measure-opacity-fonts.js`. The detector reports the same two colours at 1.9 to 1 and 3.1 to 1.

**Problem:** A due date is the most time-sensitive text on a material card. At 12px these badges are hard to read, and the green one is nearly invisible in the light theme.

**Fix:** Use a darker text token for light and a lighter one for dark, for example `text-green-700 dark:text-green-400` and `text-red-700 dark:text-red-400`, and keep the 10 percent tint. Re-measure both themes.

**Status:** CONFIRMED.

### 3. [P2] Many controls are below 44 by 44 CSS pixels

**Where:** Every page at 360. The table names the page and the source line for each target.

**Measured:**

| Target | Size (CSS px) | Page | Source |
|---|---|---|---|
| Logo link | 153.4 x 40 | every page | `Components/Layout/NavMenu.razor:27` |
| Offline status badge | 32 x 32 | every page | `Components/Layout/NavMenu.razor:12` |
| Course filter chip | 90.8 x 26 | home, calendar, FAQs | `Components/CourseFilter.razor:13` |
| Calendar month arrow | 42 x 42 | `/calendar/` | `Components/Pages/Calendar.razor:54` |
| Mobile menu close and theme | 38 x 38 each | mobile menu open | `Components/Layout/NavMenu.razor:141` and `:156` |
| Copy code button | 32 x 32 | article pages | `wwwroot/css/site.css:284` |
| Download link | 91.1 x 23 | article pages | `Components/Pages/Blog.razor:137` |
| Home back link | 296 x 20 | article pages | `Components/Pages/Blog.razor:242` |
| All Materials link | 104.9 x 20 | course page | `Components/Pages/Materials.razor:49` |
| View Other Materials | 189.7 x 38 | course page | `Components/Pages/Materials.razor:76` |
| Author link | 25.2 x 44 | article pages | `Components/Pages/Blog.razor:102` |
| Footer GitHub link | 40 x 40 | every page | `Components/Layout/MainLayout.razor:24` |
| Footer credits | 109.2 x 18 and 193.2 x 20 | every page | `Components/Layout/MainLayout.razor:34` and `:39` |
| Scroll to top | 40 x 40 | article pages, scrolling up | `Components/Pages/Blog.razor:262` |
| TOC links, open | 262 x 16 | article pages | `wwwroot/js/toc.js:82` and `:117` |
| Diagram Previous and Next | 83.6 x 34 and 54.8 x 34 | activity page | `Components/InteractiveDiagram.razor:18` and `:24` |

Every measurement comes from `measure-targets2.js` except the diagram controls, which come from `measure-diagram.js` and are reported again in Scope 2 finding 14.

Pairs closer than 8px: the offline badge and the logo are 0px apart on every page. The two footer credit links are 5px apart. No other pair is under 8px. The filter chips and the diagram controls are exactly 8px apart, so they are not in the under-8 list.

The material card title links are not in the table. Their anchor box is 21px high, but an absolute `inset-0` span inside the anchor makes the whole card the hit area. The corrected scan excludes them.

**Problem:** A thumb tap is less precise than a mouse click. A 16px to 26px high target is easy to miss while walking or holding the phone one-handed. The course filter chips, the copy button, the calendar arrows, the mobile menu buttons, and the diagram controls are the highest value fixes.

**Fix:** Add vertical padding or `min-h-11` to the small buttons and links. The footer, logo, and author link are lower value and can wait.

**Status:** CONFIRMED.

### 4. [P2] The opened mobile table of contents uses 12px type and 16px tall links

**Where:** Article pages at 360, 390, and 430. Source: `Components/Pages/Blog.razor:214` to `Components/Pages/Blog.razor:230`, `wwwroot/js/toc.js:82`, and `wwwroot/js/toc.js:117`.

**Measured:** The `<details>` summary is 294 x 52 and is a good target. The panel is closed on load. When opened, `/articles/cmsc-124-lab1` shows 30 links. Each link is 262 x 16 at 12px on a 24px pitch. `/articles/cmsc-124-act3` shows 7 links with the same size. The desktop sidebar is `display: none` below 1280px. The numbers come from `probe-details.js` and `measure-opacity-fonts.js`.

**Problem:** A student who opens the TOC gets a list of small text targets. The 24px pitch meets the WCAG 2.5.8 spacing exception only just.

**Fix:** Change the list to `text-sm` and add `py-1` or `min-h-6` to each link in `wwwroot/js/toc.js:82` and `:117`.

**Status:** CONFIRMED.

### 5. [P2] Accent text on the 10 percent accent tint fails 4.5 to 1

**Where:** Course tag on cards at `/` and `/materials/cmsc-124`, the article course chip, and `/bookings/` course tags. Source: `Components/PostsList.razor:26`, `Components/Pages/Blog.razor:79`, and `Components/Pages/Bookings.razor:49`.

**Measured:** `text-accent` on `bg-accent-dim` is 4.19 to 1 in dark and 4.28 to 1 in light at 10px to 12px. The detector reports 4.3 to 1. The numbers come from `measure-opacity-fonts.js`.

**Problem:** This tag repeats across the site. Each one is just under the AA line, so the pattern is easy to miss in a one-page check.

**Fix:** Add one token for accent text on the tint, or darken the light accent and lighten the dark accent for this use. A one-line change to the token blocks in `wwwroot/css/site.css` fixes every occurrence if the tag classes use the new token.

**Status:** CONFIRMED.

### 6. [P2] Booking course tags are 10px

**Where:** `/bookings/` at all three widths. Source: `Components/Pages/Bookings.razor:49`.

**Measured:** `span.font-mono.text-[10px].text-accent.bg-accent-dim` is 10px and 4.19 to 1 in dark and 4.28 to 1 in light. The numbers come from `measure-opacity-fonts.js`. The detector reports the same tags as `undersized-ui-text` and `low-contrast`.

**Problem:** The course tag tells a student which course a booking belongs to. At 10px it is the smallest text on the page.

**Fix:** Use `text-xs` at minimum and apply the finding 5 token fix.

**Status:** CONFIRMED.

### 7. [P2] Inline code inside table cells is 12.25px

**Where:** `/articles/cmsc-124-act3` at all three widths. Source: `wwwroot/css/site.css:260`.

**Measured:** `.prose code` is `0.875em`. A table cell is 14px, so inline code inside it is 12.25px. The page has 103 `code` elements. The table samples are 12.25px. Paragraph code is 14px. The numbers come from `probe-fonts2.js`.

**Problem:** The scanner table on the activity page compares tokens and keywords. A phone user reads that comparison at 12.25px.

**Fix:** Set a minimum for inline code, for example `font-size: max(0.875em, 13px)` on `.prose code`, or give table cells `font-size: 1rem` so the code stays at 14px.

**Status:** CONFIRMED.

### 8. [P3] The footer credit link fails contrast at 75 percent opacity

**Where:** Every page, footer. Source: `Components/Layout/MainLayout.razor:40`.

**Measured:** The "Powered by BlazorStatic" link has `opacity-75`. The effective ratio is 3.14 to 1 in light and 3.95 to 1 in dark at 14px. The WhiteLicorice link without the opacity passes. The numbers come from `measure-opacity-fonts.js`. The detector reports 3.1 to 1 in light.

**Problem:** The credit link is the least important link on the page, but it is still a link.

**Fix:** Remove `opacity-75`, or apply the opacity to a non-text icon only.

**Status:** CONFIRMED.

### 9. [P3] The decorative `#` and `>>` marks are not hidden and fail contrast

**Where:** `/materials/` and `/bookings/` for `#`, article pages and the home hero for `>>`. Source: `Components/CatalogsList.razor:20`, `Components/Pages/Bookings.razor:59`, and `Components/Pages/Blog.razor:20`.

**Measured:** The `#` marks are at 50 percent opacity and measure 1.98 to 1 in light and 2.40 to 1 in dark at 16px. The home `>>` is 30px at 50.7 percent opacity and measures 2.40 to 1 in light and 2.08 to 1 in dark. Large text needs 3 to 1. None of these elements has `aria-hidden="true"`. The numbers come from `measure-opacity-fonts.js`.

**Problem:** These marks are decoration, but a screen reader reads them as text and a low-vision user sees low-contrast text.

**Fix:** Add `aria-hidden="true"` to each decorative span. The contrast rule then does not apply. Keep the visual treatment.

**Status:** CONFIRMED. The effect of the `aria-hidden` fix is inferred, not measured.

### 10. [P3] The offline status tooltip depends on hover or keyboard focus

**Where:** Every page, navbar. Source: `wwwroot/css/site.css:174` to `wwwroot/css/site.css:178`.

**Measured:** `.offline-status-control:hover .offline-status-tooltip` and `:focus-visible` are the only rules that show the tooltip. The context reports `(hover: none)` and `(pointer: coarse)` at all three widths. The button is 32 x 32 and its `aria-label` repeats the tooltip text. The numbers come from `measure-targets2.js` and `probe-details.js`.

**Problem:** A sighted touch user cannot see the explanation of the offline badge. A screen reader user gets the label.

**Fix:** Show the tooltip on `:focus` as well, or make the badge a button that opens a short status panel on tap. The badge is not a task, so this is polish.

**Status:** CONFIRMED.

### 11. [P3] Wide tables and long code lines scroll with no visible cue

**Where:** `/articles/cmsc-124-lab1`, `/articles/cmsc-125-ps1`, and `/articles/cmsc-124-act3` at 360. Source: `Styles/app.css:148` to `Styles/app.css:153` and `wwwroot/css/site.css:211` to `wwwroot/css/site.css:217`.

**Measured:** No page has horizontal overflow. The 5 column rubric table on the lab page hides 260px inside its own `overflow-x: auto` box. The problem set table hides 264px. The activity table hides 34px. Long code lines on the lab page hide up to 585px inside the `pre`. The tables and code blocks do not widen the page. The numbers come from `probe-tables.js` and `measure-layout.js`.

**Problem:** The behaviour is correct, but a phone user sees only the first columns or the start of a long line and may not know more is there. The diagram widget has a scroll hint. The table and code block do not.

**Fix:** Add a small "Scroll sideways" hint for a table whose scroll width exceeds its client width, or a fade at the right edge. The diagram already uses this pattern.

**Status:** CONFIRMED.

### 12. [P3] Several UI labels are 12px

**Where:** The diagram step label, the FAQ section label, and the course card metadata at all three widths. Source: `Components/InteractiveDiagram.razor:47`, `Components/Pages/FAQs.razor:47`, and `Components/PostsList.razor:44`.

**Measured:** All three are 12px. The numbers come from `probe-fonts2.js` and `measure-opacity-fonts.js`. Body text is 16px. The mobile TOC links at 12px are covered in finding 4.

**Problem:** 12px is small for a phone, but these are labels and not body copy. The diagram step label and the card metadata carry useful context.

**Fix:** Raise them to 13px or 14px if the owner wants a uniform floor. The layout has room.

**Status:** CONFIRMED.

## Scope 2 findings

### Measured control row before the removal

The activity page has two diagrams. The first is titled "One token record, built from characters" and has 3 steps. The second is titled "The scanner cursor moves forward" and has 4 steps. Both use the same component. The table below is from `measure-diagram.js` at 360, 390, and 430. The sizes are the same at all three widths.

| Control | Size (CSS px) | Row |
|---|---|---|
| Previous | 83.6 x 34 | 1 |
| Step status | 96 x 16 | 1, vertically centred |
| Next | 54.8 x 34 | 1 |
| Speed label | 111 x 36 | 2 |
| Speed select | 67 x 36 | 2 |
| Play | 54.8 x 34 | 2 |

The control row has `gap: 8px` and `padding: 12px 20px`. Its height is 103px, which is two lines. It wraps at 360, 390, and 430.

### After the removal

I removed the Speed label and the Play button from the live DOM after the widget initialized. The row became one line of 59px. The three remaining controls need 250.4px. The content box is 254px at 360, 284px at 390, and 324px at 430. The spare width is 3.6px, 33.6px, and 73.6px. The controls sit at left 53, 144.6, and 248.6. The numbers come from `simulate-removal.js`.

There is no orphaned separator, no empty wrapper, and no stale `aria` label in the markup. The `ml-auto` class on the Speed label leaves with the label. The `data-diagram-controls` wrapper must stay because the script uses it to reveal the row after init. The status keeps `aria-live="polite"`.

The row is complete but left packed. Add `justify-between` to the wrapper class on `Components/InteractiveDiagram.razor:16` to distribute the three controls. Keep `flex-wrap` as a safety for larger text. If the owner wants more room at 360, change the status `min-w-24` on line 22 to `min-w-20`, which frees 16px.

### 13. [P0] Removing the Play and Speed markup without the script change breaks the widget

**Where:** `Components/InteractiveDiagram.razor:28` to `:36` and `wwwroot/js/interactive-diagrams.js:1350` to `:1354`, `:1363` to `:1370`, and `:1391` to `:1392`.

**Measured:** I removed the Speed label and the Play button from the live DOM before the renderer initialized, without changing the script. The first widget ended in `data-diagram-initialized="error"`. Its controls stayed hidden. Its error text was "The interactive diagram renderer could not be loaded." Its source was visible and it had no SVG. The second widget stayed in `loading` because it was below the fold. The script is `probe-removal-failure.js`. The cause is `state.playButton` and `state.speedSelect` being null when the listeners are added at lines 1363 and 1368.

**Problem:** The removal is a two-file change. If the owner edits only the Razor file, every diagram on the page fails and shows a misleading load error. The reader sees the raw Mermaid source instead of the rendered diagram.

**Fix:** Change both files in one commit. Remove `playButton` and `speedSelect` from the state object, remove their listeners and disabled assignments, remove `populateSpeedSelect`, and delete the playback block and the speed constants if they become unused. If the owner wants a smaller diff, guard each access with a null check, but that leaves dead playback code and a stale `diagram-play-speed` localStorage key.

**Status:** CONFIRMED.

### 14. [P2] Previous and Next are 34px high

**Where:** `/articles/cmsc-124-act3` at 360, 390, and 430. Source: `Components/InteractiveDiagram.razor:18` to `:27`.

**Measured:** Previous is 83.6 x 34. Next is 54.8 x 34. The status is 96 x 16. The gap is 8px. The numbers come from `measure-diagram.js`. After the removal the buttons keep the same size, from `simulate-removal.js`.

**Problem:** These are the main controls for every diagram. A 34px height is below the 44px phone target.

**Fix:** Add `py-3` or `min-h-11` to both buttons. The row has 3.6px of spare width at 360, so the height change is safe. The width change is small because the labels are short.

**Status:** CONFIRMED.

### 15. [P2] The post-removal control row has 3.6px to spare at 360

**Where:** `Components/InteractiveDiagram.razor:16` to `:37`.

**Measured:** The row needs 250.4px of a 254px content box at 360. The spare is 3.6px. At 390 the spare is 33.6px and at 430 it is 73.6px. The row is left packed. The numbers come from `simulate-removal.js`.

**Problem:** The row fits, but only just at 360. A larger font or a user text setting will wrap it again. At 390 and 430 the row leaves unused space on the right.

**Fix:** Add `justify-between` to the wrapper class on `Components/InteractiveDiagram.razor:16`. Keep `flex-wrap` as a safety. If the owner wants more room at 360, change the status `min-w-24` on line 22 to `min-w-20`.

**Status:** CONFIRMED for the measurements. The `justify-between` result is INFERRED.

### 16. [P3] The step content height changes by 28px, so content below the widget shifts

**Where:** `/articles/cmsc-124-act3`, second widget, at 360. Source: `Components/InteractiveDiagram.razor:46` to `:65`.

**Measured:** The diagram stage is 82px on every step and the viewport is 96px. The widget height is 602, 578, 606, and 578 for steps 1 to 4. The document height moves between 11151 and 11179. The page scroll position and the widget top stay at the same values. The scripts are `probe-widget-height.js` and `probe-motion-widget2.js`.

**Problem:** The scroll position does not jump, but the content below the widget moves by up to 28px when the step changes. `PLAYBOOK.md:146` says the reserved heights mean Previous, Next, and Play never move the surrounding page. That sentence is true for the stage and false for the surrounding page.

**Fix:** Reserve the tallest step header and description height, not only the stage, or accept the shift. Update `PLAYBOOK.md:146` to say the stage is reserved and the step text still changes height.

**Status:** CONFIRMED.

### 17. [P3] The README and PLAYBOOK still document Play and Speed

**Where:** `README.md:147` to `README.md:149` and `PLAYBOOK.md`, section Interactive Diagrams, subsection Playback.

**Measured:** `README.md:147` says Previous, Next, and Play never move the page. `README.md:149` describes the Speed control, its multipliers, and the `diagram-play-speed` key. No page text mentions Play or Speed except the control labels themselves. The status is "Step 1 of N" with `aria-live="polite"`. `measure-diagram.js` scanned all visible text and found only the Speed label and the Play button.

**Problem:** The page text is clean. The repository docs will be wrong after the removal.

**Fix:** Update both files in the same change. Remove the Play and Speed paragraphs, or mark them as removed. Keep the description of Previous and Next.

**Status:** CONFIRMED.

### Without Play, how a phone user learns that a diagram has more steps

The widget shows the diagram title and description in the header. The step body shows a "Step 1" label, the step title, and the step description. The control row shows Previous, which is disabled on step 1, the status "Step 1 of 3", and Next, which is enabled. When the diagram is wider than the viewport, the hint says "Scroll sideways to view the full diagram." The counter and the Next button are the only signal that more steps exist. There is no animation and no autoplay. The status is announced politely on a step change. This is enough for a phone user to find the remaining steps.

The removal leaves no page text about Play or Speed. The only text that will disappear is the Play button label and the Speed label. The README and PLAYBOOK are the only stale descriptions, and they are not on the page.

## Not checked

- Real iOS Safari and Android Chrome on physical devices. The audit used Chromium 148, headless, with emulated touch. It did not use WebKit or Gecko. Safari touch scrolling, safe-area insets, and dynamic viewport height were not exercised.
- The service worker. It was blocked for every context as the brief required. Offline install, update, repair, and the installed PWA were not tested.
- Landscape orientation.
- Browser zoom and OS text scaling.
- The submission dropdown. No material in `Content/Materials` declares `submissions`, so no audited page renders the menu. The hover and click behaviour of `submission-menu.js` was not exercised.
- The grades viewer. It is a closed Google Apps Script app outside this repository.
- The end-to-end suite. The brief said not to run it.
- Runtime performance. The Playbook describes a 3.5 MB Mermaid bundle. I did not time it. No CPU or network profiling was done.
- The detector's `skipped-heading` findings (3), `overused-font` findings (5), `straggler` advisories (45), and `unbalanced-heading` advisories (3). These are outside the two scopes. The full output is in `detector.json`.
- Images. I read no screenshot. Every finding is from a DOM measurement or the source code.
- The `output/` build. The working tree was clean at `c13f018`. The brief says the build matches the source. I did not rebuild it.
- The `aria-hidden` fix in finding 9 and the `justify-between` fix in finding 15 are inferred. They were not applied or measured.
