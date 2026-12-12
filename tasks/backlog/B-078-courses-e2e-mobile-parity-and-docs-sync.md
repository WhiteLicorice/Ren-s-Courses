# B-078 — Add Courses E2E mobile/desktop parity tests and sync documentation

**Status:** DONE
**Severity:** Should fix
**Source:** Owner priority request on 2026-12-12
**Depends on:** B-077

## Impact

Adding the `Courses` tab and moving course description, prerequisites, and material count from `/materials/{TagName}` to `/courses/{CourseKey}` changes navigation item counts, route coverage, and layout surfaces. Without Playwright E2E tests (both desktop and mobile viewports) and updated project docs, regressions in mobile touch targets, horizontal overflow, or navigation parity could go undetected.

## Evidence

- `tests/e2e/navigation.spec.js:78-86` asserts 4 dropdown items (7 total menu entries) and needs updating to 5 dropdown items (8 total entries) plus `Courses` link verification.
- `tests/e2e/mobile.spec.js:11` checks mobile zero-overflow routes and does not yet include `/courses/` or `/courses/fixture-course-a`.
- `PRODUCT.md`, `DESIGN.md`, and `TESTING.md` do not yet list `/courses` or `/courses/{CourseKey}` or updated test counts.

## Expected behavior

1. `tests/e2e/navigation.spec.js` reflects the 8 menu entries (3 top-level + 5 dropdown) and verifies the `Courses` nav link.
2. `tests/e2e/mobile.spec.js` includes `/courses/` and `/courses/fixture-course-a` in its zero-horizontal-overflow mobile checks.
3. A new `tests/e2e/courses.spec.js` suite verifies `/courses`, `/courses/fixture-course-a`, and `/materials/fixture-course-a` across desktop (`1280px`) and mobile (`375px`) viewports:
   - `/courses` renders all fixture courses and their descriptions with clickable links to `/courses/{key}`.
   - `/courses/fixture-course-a` displays description, prerequisites, material count, schedule/venue, and links to `/materials/fixture-course-a`.
   - `/materials/fixture-course-a` omits description, prerequisites, and material count, and links to `/courses/fixture-course-a`.
   - Touch targets on mobile are `>= 44px`, zero horizontal overflow on both viewports, and visual structure maintains desktop/mobile parity.
4. `PRODUCT.md`, `DESIGN.md`, and `TESTING.md` accurately reflect the new `Courses` routes, components, and test counts.

## Acceptance criteria

- [x] `tests/e2e/navigation.spec.js`, `tests/e2e/mobile.spec.js`, and `tests/e2e/courses.spec.js` pass against rebuilt `output-e2e/`.
- [x] Desktop (`1280px`) and mobile (`375px`) Playwright checks confirm zero horizontal overflow and `>= 44px` mobile tap targets on `/courses` and `/courses/fixture-course-a`.
- [x] `PRODUCT.md`, `DESIGN.md`, and `TESTING.md` are updated accurately.
- [x] All CI gates (`.NET`, `JS`, `Python`, `Task board`, `Conflict markers`) pass.

## Verify

```bash
npm run build:e2e-site
npx playwright test tests/e2e/courses.spec.js tests/e2e/navigation.spec.js tests/e2e/materials.spec.js tests/e2e/mobile.spec.js --project=chromium --project=mobile-chromium
dotnet test tests/Ren.Courses.Tests/Ren.Courses.Tests.csproj
npm test
python3 -B tasks/validate_board.py && python3 -B -m unittest discover -s tasks -p "test_*.py"
```

## Out of scope

- Changes to C# backend or Razor UI logic already completed in `B-077` (unless a defect is uncovered by E2E).

## Started

2026-12-12 on branch `feat/b-078-courses-e2e-docs` (base `9a65983b024100af5aa276e8e32477658f5be565`).

## Outcome

Completed on `feat/b-078-courses-e2e-docs` (`9f74651`, `fda4d05`), verified by independent Round 2 review (`VERDICT: PASS`), and fast-forward merged into `backlog`. Added `tests/e2e/courses.spec.js` (desktop `1280px` and mobile `375px` parity, zero horizontal overflow, `>= 44px` tap targets), updated `tests/e2e/navigation.spec.js` and `tests/e2e/mobile.spec.js`, and synced `PRODUCT.md`, `DESIGN.md`, and `TESTING.md` (`383 tests` in 17 files; 58/58 targeted Playwright tests passed).
