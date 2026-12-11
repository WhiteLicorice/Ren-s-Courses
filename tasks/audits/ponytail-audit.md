# Ponytail audit: diagram Play and Speed removal, and phone suitability

Audited at commit `c13f018`, branch `master`. No project file changed.

## What this repo does

Ren's Courses is a static course site for university courses. It builds Markdown materials into HTML pages, generates a PDF for each material, and installs as an offline PWA. A small vanilla JavaScript layer runs the browser behavior.

Load assumed: one instructor publishes content from CI, and many students read it on phones, often on mobile data. The site is read-only. There are no concurrent writes, accounts, or money paths. The risk sits in broken page behavior and wasted phone data, not in server load.

Baseline: I ran `npm test` today. Result: 12 suites, 243 tests, all passed. `TESTING.md:20-24` records .NET 217 and Playwright 316. I did not run those gates.

---

## Scope 1 findings

The owner decided to remove Play and Speed. Previous and Next stay. The findings below list everything the removal must delete or change. I do not argue the decision.

### Must change

1. **The playback engine and its pacing constants**
   - **What this is:** `wwwroot/js/interactive-diagrams.js:5-64` defines the `PLAY_*` hold constants, the speed functions, and `playSpeed`. `wwwroot/js/interactive-diagrams.js:1023-1313` holds the session machine: `createSession`, `cancelSession`, `releasePlayButton`, `stopPlayback`, `pausePlayback`, `sessionIsLive`, `remainingHold`, `startHold`, `rescheduleHold`, `applySpeed`, `requestPanFrame`, `enterPhase`, `resumePhase`, `prefersReducedMotion`, `pageForward`, `advanceStep`, `finishPhase`, `runPan`, `startPlayback`, and `observeMotionPreference`.
   - **Problem:** Every one exists only for Play. `atRightEdge` (`wwwroot/js/interactive-diagrams.js:774-777`) is called only by `finishPhase` and `observeMotionPreference`. `createMotionQuery` (`wwwroot/js/interactive-diagrams.js:429-436`) feeds only `state.motionQuery`, which only playback reads. No manual path calls any of them.
   - **Fix:** Delete the ranges. Keep `stepTo` as a small manual helper, or call `showStep` from the button handlers. Delete `state.playback`, `state.paused`, `state.motionQuery`, and `state.playButton`.
   - **If we skip it:** The state machine stays with no control able to start it. The next reader must trace about 290 lines to learn that the feature is unreachable. Jest and Playwright keep a large timing surface that can flake under load.
   - **Status:** CONFIRMED. I traced every caller with grep over the whole tree.

2. **The Speed control and its stored value**
   - **What this is:** `PLAY_SPEEDS`, `PLAY_DEFAULT_SPEED`, `PLAY_SPEED_KEY`, `playSpeed`, `parseSpeed`, `readStoredSpeed`, `storeSpeed`, and `formatSpeed` at `wwwroot/js/interactive-diagrams.js:35-64`. `populateSpeedSelect` at `wwwroot/js/interactive-diagrams.js:1012-1021`. The select state and change listener at `wwwroot/js/interactive-diagrams.js:1354` and `1367-1370`. The disabled line at `wwwroot/js/interactive-diagrams.js:1392`. The init read at `wwwroot/js/interactive-diagrams.js:1440`.
   - **Problem:** The Speed select and the `diagram-play-speed` key exist only to change playback pacing. `applySpeed` also keeps `diagramStates` in a second role, which hides that the array is still needed for cleanup.
   - **Fix:** Delete all of it. Leave the stored key in readers' browsers. Do not add cleanup code the removal does not need. See the state note below.
   - **If we skip it:** A select with no consumer remains, and `applySpeed` hides the real purpose of `diagramStates`.
   - **Status:** CONFIRMED.

3. **The Play and Speed markup in the component**
   - **What this is:** `Components/InteractiveDiagram.razor:28-36` renders the Speed label, the `<select data-diagram-speed>`, and the Play button. The Play button carries `aria-pressed`.
   - **Problem:** Both controls start playback or change its rate. Nothing else uses them. The `aria-pressed` attribute has no other owner.
   - **Fix:** Delete lines 28-36. Keep Previous, the status output, Next, and the `[data-diagram-controls]` container.
   - **If we skip it:** Students see controls that do nothing after the script change.
   - **Status:** CONFIRMED. The component is the only Razor source of these hooks.

4. **The fixture mirror and two .NET assertions**
   - **What this is:** `tests/fixtures/diagram-fixtures.js:379-380` emits the Speed select and the Play button. `tests/Ren.Courses.Tests/BlogPageTests.cs:455` asserts the fixture carries `data-diagram-speed`. `tests/Ren.Courses.Tests/BlogPageTests.cs:283` asserts the widget renders exactly three buttons.
   - **Problem:** The fixture hand-mirrors the Razor component. A partial removal leaves both suites passing against markup the site no longer emits. Line 283 counts Play as the third button. It fails as soon as Play leaves the component. Line 455 fails as soon as the fixture or the component drops the speed hook.
   - **Fix:** Remove fixture lines 379-380. Remove the assertion at `BlogPageTests.cs:455`. Change `BlogPageTests.cs:283` from 3 to 2 in the same step that edits the component. The whole-token contract check at `BlogPageTests.cs:446-451` stays.
   - **If we skip it:** The suites test controls the site no longer has, and the .NET gate fails on the button count.
   - **Status:** CONFIRMED. I read both assertions and the emitted button set.

5. **The playback and speed Jest tests**
   - **What this is:** `wwwroot/js/__tests__/interactive-diagrams.test.js:573-733` holds the speed cases. `735-1266` holds the playback cases. Helper blocks at `19-28`, `30-36`, `132-140`, `146-168`, `171-193`, and `201-203` exist only for them.
   - **Problem:** These 34 cases assert pacing, panning, seeks, pause, reduced motion, and speed persistence. The behavior goes away, so the cases cannot pass and should not be kept as placeholders.
   - **Fix:** Delete the ranges. Keep `mount`, `widgets`, `stepsOf`, `px`, `renderedDefinitions`, `control`, and `statusText`. Keep `control` because Previous and Next use it.
   - **If we skip it:** The suite fails against the new script, or it keeps dead helpers that imply playback still exists.
   - **Status:** CONFIRMED. I counted 34 cases: 10 speed, 22 playback, and 2 single-step control cases.

6. **The playback and speed Playwright tests**
   - **What this is:** `tests/e2e/interactive-diagrams.spec.js:297-527` holds nine playback and speed cases and their pacing comment. `watchOneStep` (`95-143`), `distinctPositions` (`145-153`), and the pacing constants (`89-93`) serve only those cases.
   - **Problem:** They press Play and watch real 10-second holds. The control goes away. They are also the slowest tests in the suite.
   - **Fix:** Delete those ranges. Keep the readable-width, cue, keyboard-pan, height, theme, palette, below-fold, architecture, and route-guard tests. In "every step keeps the same widget height and the controls behave" (`271-295`), delete the Play block at `288-294`. Keep the height and Previous/Next assertions.
   - **If we skip it:** The e2e suite cannot pass against the new component, and it spends its longest wall-clock budget on a removed feature.
   - **Status:** CONFIRMED.

7. **Retained behavior that only tests reach through Play**
   - **What this is:** Jest "disables playback when a diagram has only one step" (`wwwroot/js/__tests__/interactive-diagrams.test.js:552-562`), "the speed control is disabled with the play button on a single step" (`564-571`), and "a panning step announces its own step once" (`1130-1146`). The Play block in the Playwright height test (`tests/e2e/interactive-diagrams.spec.js:288-294`).
   - **Problem:** These cases cover behavior that stays. A single-step widget must still render and stay usable. The live region must still change once per manual step. But the cases reach that behavior only through Play. Play goes away, so the cases go. The single-step control state then has no test.
   - **Fix:** Replace the single-step case with one assertion that Previous and Next are disabled and the widget still renders. Delete the announcement case, because manual navigation writes the status once per step and no other path writes it. Keep the height test minus its Play block.
   - **If we skip it:** A single-step diagram can regress without a test. The suite also loses its only check that the live region does not spam.
   - **Status:** CONFIRMED.

8. **The dead scroll read-back and the disabled-select CSS**
   - **What this is:** `setScrollLeft` writes `commandedScrollLeft` at `wwwroot/js/interactive-diagrams.js:762-768`. `collectSteps` initializes it at `wwwroot/js/interactive-diagrams.js:1324`. The scroll listener computes `moved` from it and calls `stopPlayback` at `wwwroot/js/interactive-diagrams.js:1373-1386`. `wwwroot/css/site.css:490-494` styles disabled controls, including `select:disabled`.
   - **Problem:** The read-back exists so the playback takeover guard can tell a browser clamp from a reader grabbing the diagram. With Play gone, nothing reads `commandedScrollLeft`. The Speed select no longer exists, so `select:disabled` matches nothing.
   - **Fix:** Keep `setScrollLeft` as `step.viewport.scrollLeft = target`. Delete the read-back, the `commandedScrollLeft` field, the `moved` branch, and `select:disabled`. Keep the listener's `updateOverflowCues` call. Keep `button:disabled`.
   - **If we skip it:** A comment promises a playback invariant no code enforces, and a CSS selector targets an element that cannot exist.
   - **Status:** CONFIRMED.

### Should change

9. **The documentation and recorded counts**
   - **What this is:** `README.md:147` and `149` describe Play and Speed. `PLAYBOOK.md:146`, `149-162`, and `275` describe playback, speed, and the timeout reason. `TESTING.md:88` and `181` list playback and speed in the script and spec tables. `TESTING.md:20-24` and `PLAYBOOK.md:30-38` hold gate counts.
   - **Problem:** The docs teach a feature the site no longer has. They also record counts that the removal changes.
   - **Fix:** Remove the Speed paragraph at `README.md:149`. Replace "Previous, Next, and Play" with "Previous and Next" at `README.md:147` and `PLAYBOOK.md:146`. Delete the Playback subsection at `PLAYBOOK.md:149-162`. Update the two TESTING rows. Replace the timeout reason at `PLAYBOOK.md:275` and `playwright.config.js:29-33`. Re-record the gate counts only after the final run.
   - **If we skip it:** The next reader builds on a false contract. The project rules name that failure mode.
   - **Status:** CONFIRMED.

10. **The 60-second Playwright timeout rationale**
    - **What this is:** `playwright.config.js:29-33` and `PLAYBOOK.md:275` give one reason for the global 60-second timeout. The playback tests watch real 10-second holds. The comment says one worker stays busy for minutes.
    - **Problem:** That reason leaves with the tests. No remaining test declares a need above the 30-second default. The palette-coverage test at `tests/e2e/interactive-diagrams.spec.js:669-754` mounts eight diagram pages in a row and is the one most likely to pass 30 seconds.
    - **Fix:** Change the comment now. Keep the timeout at 60 until one measured full run shows the new worst case fits 30. Then lower it in a separate change.
    - **If we skip it:** The comment lies about the suite. If you lower the timeout without a measurement, the palette test may flake.
    - **Status:** INFERRED. A full e2e run is the observation that decides the timeout.

### What must stay (Question 2)

- `setScrollLeft` (`wwwroot/js/interactive-diagrams.js:762-768`) and `setScrollRatio` (`770-772`) carry the horizontal position across a manual step change.
- The viewport scroll listener (`wwwroot/js/interactive-diagrams.js:1373-1386`) updates the overflow cues for a reader swipe. Keep it. Remove only the playback takeover branch.
- `stepTo` (`wwwroot/js/interactive-diagrams.js:1188-1198`) becomes manual navigation. Keep its call sites at `1357-1362`.
- `showStep` (`wwwroot/js/interactive-diagrams.js:990-1010`) keeps the proportional scroll carry and the live region. Remove the `preserveScroll` option and the playback sentence in its comment.
- `reserveStepHeight` (`720-734`) and `applyLayout` (`662-690`) keep the page still when a reader steps.
- `updateOverflowCues` (`736-750`), `scrollRatio` (`752-756`), the `data-overflow-left` and `data-overflow-right` cues, and `tabindex` stay.
- `diagramStates` (`90`) and `pruneDisconnectedStates` (`1399-1416`) still remove the measure host for a widget the reader removed. Keep them. `applySpeed` no longer reads the array, but cleanup still does.

### State that survives (Question 4)

- **localStorage:** The key `diagram-play-speed` is written at `wwwroot/js/interactive-diagrams.js:37`. After the removal nothing reads it. It is inert. Leave it. Do not add a migration line.
- **Service worker:** The old script is an exact asset in the active immutable snapshot (`Offline/service-worker.template.js:18-20`, `524-536`). A new build changes the script bytes, so it changes the offline build ID (`Services/OfflineBundleGenerator.cs:353-368`). The page also requests a new content-hashed script URL (`PLAYBOOK.md:128`). Until the new worker activates, the old snapshot can serve the old page and the old script together. Activation deletes the old snapshot (`Offline/service-worker.template.js:454-461`). A page and a script from different builds do not mix.
- **Offline readers:** A reader who stays offline keeps the old snapshot and the old Play button until they next go online. That is the normal snapshot rule, not a defect. One consequence is a full snapshot download on the next online visit. See Scope 2 finding 15.

### Authored content (Question 5)

No material under `Content` or the submodule mentions Play or Speed for the widget. A grep over `Content` and `Dependencies/RensMarkdownTemplates/src` found no widget instruction. The shared model has only Title, Key, Description, NarrowDirection, and Steps (`Dependencies/RensMarkdownTemplates/src/RensMarkdownTemplates/Models/LearningDiagram.cs:3-20`). The 14 diagram declarations carry no play or speed key. The grep hits for "Play" and "Speed" in `Content` are course text about games and Godot, such as `Content/Materials/cmsc-197-gdd-act4.md:269`.

---

## Scope 1 removal plan

### Order of removal (Question 7)

The order keeps every gate green at each step. It also keeps the shipped page correct. The two coupled checks are named.

1. Delete the Playwright playback tests, helpers, constants, and the Play block in the height test. Verify: `npm run test:e2e` passes at the new count. Verify: `grep` finds no `data-diagram-action="play"` in `tests/e2e`.
2. Delete the Jest speed and playback tests and their helpers. Verify: `npm test` passes with 12 suites and 209 tests. That is 243 minus 34.
3. Delete the .NET speed assertion at `tests/Ren.Courses.Tests/BlogPageTests.cs:455`. Verify: `dotnet test tests/Ren.Courses.Tests/Ren.Courses.Tests.csproj --configuration Release` passes at 217.
4. Delete the JavaScript playback and speed code, the dead scroll read-back, and the `select:disabled` rule. Verify: `npm test` passes. The fixture still emits Play and Speed, and no remaining test uses them.
5. Delete the Razor Speed and Play markup at `Components/InteractiveDiagram.razor:28-36`. Change `tests/Ren.Courses.Tests/BlogPageTests.cs:283` from 3 to 2 in the same step. Verify: `dotnet test` passes at 217. Verify: `npm run test:e2e` still passes, because its fixtures are independent of the component.
6. Delete fixture lines 379-380 in `tests/fixtures/diagram-fixtures.js`. Verify: `npm test` and `npm run test:e2e` pass. Verify: the .NET contract test still passes.
7. Update the docs and comments listed in finding 9. Verify: no gate depends on them. Run all four gates once.
8. Re-measure the Playwright timeout and set it. Verify: one full `npm run test:e2e` run.

Do not split step 5. The component and the button count must change together, or the .NET gate fails. Step 4 must come before step 5. If the component drops the controls first, `enhanceDiagram` queries null elements on the real page.

### Line estimate per file (Question 8)

| File | Lines | Detail |
|---|---:|---|
| `wwwroot/js/interactive-diagrams.js` | -390 | Ranges `5-64`, `429-436`, `762-767`, `984-992`, `1012-1021`, `1023-1313` minus the kept `stepTo`, `1324`, `1338-1340`, `1353-1354`, `1363-1371`, `1382-1384`, `1391-1392`, `1440`. |
| `wwwroot/js/__tests__/interactive-diagrams.test.js` | -780 | 1709 lines become about 929. 34 cases and their helpers. |
| `tests/e2e/interactive-diagrams.spec.js` | -300 | 988 lines become about 688. Nine cases, two helpers, the pacing constants, and the Play block. |
| `Components/InteractiveDiagram.razor` | -9 | Lines 28-36. |
| `tests/fixtures/diagram-fixtures.js` | -2 | Lines 379-380. |
| `tests/Ren.Courses.Tests/BlogPageTests.cs` | -1, 1 changed | Line 455 removed. Line 283 changes 3 to 2. |
| `wwwroot/css/site.css` | -2 | Lines 490-494 reduce to `button:disabled`. |
| `playwright.config.js` | 0, comment changed | Lines 29-33. |
| `README.md` | -2 | Lines 147 and 149. |
| `PLAYBOOK.md` | -15 | Lines 146, 149-162, and 275. |
| `TESTING.md` | 0, 2 rows changed | Lines 88 and 181. |

Total: about 1,490 lines removed. No dependency changes.

---

## Scope 2 findings

The phone is 360 to 430 CSS pixels, touch input, no hover, no keyboard. Each finding names the case.

11. **Phone tap targets are too small**
    - **What this is:** The mobile table of contents links are `text-xs` with no vertical padding (`wwwroot/js/toc.js:82`, `117`). The Download and Submit triggers are `text-sm` with no padding (`Components/Pages/Blog.razor:137`, `153`, `170`). The course filter chips are `px-3 py-1 text-xs` (`Components/CourseFilter.razor:12`, `Components/Pages/Calendar.razor:44`). The diagram Previous and Next buttons are `px-3 py-2 text-xs` (`Components/InteractiveDiagram.razor:19`, `25`).
    - **Problem:** At 360px, a TOC row is about 16px high. Download and Submit are about 20px. A chip is about 24px. A diagram button is about 34px. All sit below the comfortable 44px touch target. A student who taps the wrong TOC entry lands in the wrong section. A student who misses Download gets no file. The TOC is the phone replacement for the hidden desktop sidebar, so it is the main article navigation.
    - **Fix:** Add `py-2` to the mobile TOC link. Add `py-2` or `min-h-11` to the material action links and the chips. Raise the diagram buttons to `py-2.5` or `min-h-11`. Keep the desktop sizes if space matters.
    - **If we skip it:** Students need extra taps for the most common phone actions, and the TOC is the hardest to hit.
    - **Status:** CONFIRMED at the class level. The pixel heights follow from Tailwind's `text-xs` line box of 1rem and the stated padding. A browser measurement at 360px confirms the exact boxes.

12. **Long mobile TOC entries hide their full text behind a hover title**
    - **What this is:** `wwwroot/js/toc.js:110-115` truncates each heading to 35 characters and puts the full text in `title`.
    - **Problem:** The desktop sidebar can show `title` on hover. A phone cannot. A heading longer than 35 characters, such as a lab step name, shows 35 characters plus "...". A touch reader has no way to read the rest before tapping. The truncated text is also the name a screen reader reads.
    - **Fix:** Do not truncate the mobile list. Let it wrap. Keep `truncate` only on the desktop list, or keep the full text as the accessible name and clamp only the visible line. The mobile list already sits in a scrollable panel.
    - **If we skip it:** Students guess which entry to tap, and some tap the wrong section.
    - **Status:** CONFIRMED.

13. **The whole calendar page blocks text selection**
    - **What this is:** `Components/Pages/Calendar.razor:10` adds `select-none` to the page root.
    - **Problem:** On a phone, long-press selection is the way to copy a date, a venue, or an event title. The class turns selection off for the whole calendar, so the student gets no selection handles. It also blocks copy on desktop.
    - **Fix:** Delete `select-none` from line 10. One class. If a drag gesture needs it, scope it to the grid cells that use the gesture.
    - **If we skip it:** Students cannot copy schedule details into a message or a note.
    - **Status:** CONFIRMED.

14. **The offline status explanation has no touch path**
    - **What this is:** `.offline-status-tooltip` becomes visible only on `:hover` or `:focus-visible` (`wwwroot/css/site.css:174-178`). The badge is a button. A tap fires the click handler at `wwwroot/js/site.js:397-401` and runs the update or repair action.
    - **Problem:** A sighted phone user sees a spinner, check, or X icon with no explanation. `:focus-visible` normally does not match a tap, so the tooltip stays hidden. Screen reader users hear the `aria-label`, so they are covered. Sighted touch users are not.
    - **Fix:** Change the tooltip trigger from `:focus-visible` to `:focus`. One selector. Keep the `aria-label`.
    - **If we skip it:** Students see an unexplained icon, and some tap it and start a cache update they did not want.
    - **Status:** INFERRED. A phone or a touch-emulated browser confirms whether a tap matches `:focus-visible`.

15. **Every visit can download the whole site, including every PDF**
    - **What this is:** The service worker caches every generated route and every local asset, including PDFs (`Offline/service-worker.template.js:228-267`). `Services/OfflineBundleGenerator.cs:69-80` and `173-174` add each route and each `<a href="...pdf">`. The local `output/` build on this machine has 68 routes and 107 assets, 15.7 MB in total, with 53 PDFs at 10.4 MB. I measured this from `output/offline-manifest.json`. I did not verify that build against commit `c13f018`. A new build gets a new snapshot name, so the worker fetches every entry into the new cache and then deletes the old one (`Offline/service-worker.template.js:240-245`, `454-461`).
    - **Problem:** A student on a phone on mobile data pays about 16 MB after one page load. They pay it again after every build that changes any byte, because the snapshot is rebuilt from the network. The removal of Play and Speed changes the script bytes, so it triggers one more full download for every returning reader.
    - **Fix:** In `installSnapshot`, copy entries with the same URL from the previous snapshot cache into the new cache before fetching. Fetch only the missing URLs. The build ID already covers the bytes, so a copied entry is the one the manifest names. If that is too much, prefetch PDFs on demand and keep HTML, CSS, JavaScript, fonts, and Mermaid eager.
    - **If we skip it:** Students on limited data get a slow first visit and repeated background downloads they did not ask for.
    - **Status:** CONFIRMED for the manifest contents and the fetch-all path. The 15.7 MB figure comes from the local `output/` build, not a fresh CI build, so the exact number moves with content.

16. **No gate runs the site as a phone**
    - **What this is:** `playwright.config.js:79-95` uses `devices['Desktop Chrome']`, `devices['Desktop Firefox']`, and Desktop Chrome again for Edge. All mobile checks resize a desktop context (`tests/e2e/navigation.spec.js:161`, `tests/e2e/interactive-diagrams.spec.js:48`). The touch check inspects CSS and then scrolls with `page.mouse.wheel` (`tests/e2e/interactive-diagrams.spec.js:255-268`). The mobile TOC is never mounted below 1280 (`tests/e2e/toc.spec.js:20`).
    - **Problem:** A desktop context reports `hover: hover` and `pointer: fine`. The `@media (hover: none)` copy button rules (`wwwroot/css/site.css:308-312`) and the `@media (hover: hover)` submission menu rules (`wwwroot/css/site.css:560-564`) run as desktop in every test. A change that breaks touch scrolling, the mobile TOC, or a hover-only rule passes the suite.
    - **Fix:** Add one Playwright project with a phone descriptor, such as `devices['Pixel 7']`, with touch and no hover. Add one TOC test at 375px. Add one calendar test below 768px. This is test-only and small.
    - **If we skip it:** The owner's stated device class has no automated guard.
    - **Status:** CONFIRMED.

---

## Verdict

Scope 1 is bounded but crosses seven code and test files. One hidden .NET assertion counts the Play button, so the component and that count must change together. Follow the order above. Scope 2 is mostly responsive. The phone TOC, the material actions, and the filter chips are hard to tap, the mobile TOC truncates text behind a hover-only title, and the calendar blocks selection. Fix the touch targets and the mobile TOC first. The service worker data cost is the largest item and needs a design call. I left out three smaller phone observations.

## Lean

-1,490 lines, -0 dependencies possible.

## Not checked

- I ran `npm test` only. I did not run the .NET, Playwright, Edge, or Python gates.
- I had no browser. I did not measure rendered sizes, touch behavior, smooth-scroll timing, or a real service worker install.
- I did not read `Models`, `Services` beyond `OfflineBundleGenerator.cs`, `Components/Pages/Bookings.razor` details beyond the layout, or the submodule tests.
- I did not verify that the local `output/` build matches commit `c13f018`.
- The line estimates are approximate.
