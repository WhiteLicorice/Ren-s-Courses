# B-049 — Split lecture and laboratory into separate courses

**Status:** DONE
**Severity:** Should fix
**Source:** The owner, 2026-12-11: "Additionally, the laboratory and lecture of each course is a separate course from each other (do this refactor). For example, cmsc-124-lab is different from cmsc-124-lec. Fold this in as a ticket, updating materials depot as well."
**Depends on:** —

## Impact

Lecture and laboratory sections of the same catalog course (for example, `CMSC 124` Lecture vs. Laboratory, or `CMSC 131` Laboratory when only the lab section is taught) previously shared a single tag (`cmsc-124`, `cmsc-125`, `cmsc-131`). Activating `cmsc-131` exposed both lecture and lab materials, bookings, FAQs, and RSS feeds under one combined tag instead of letting lecture and laboratory be toggled, filtered, and subscribed independently.

## Evidence

- `Ren-s-Grades-Viewer/objects/CourseDirectory.ts` already tracks lecture and laboratory offerings independently per academic year (for A.Y. 2026-2027: `CMSC 124` Lecture + Laboratory and `CMSC 131 Laboratory` only).
- `.github/workflows/build-and-publish.yml:34` set `ACTIVE_COURSES: "cmsc-124,cmsc-131"`.
- `WhiteLicorice/RensMaterialDepot` carried 96 files tagged with bare `cmsc-124`, `cmsc-125`, or `cmsc-131` across `Bookings/`, `Events/`, `FAQs/`, `Materials/`, and `Projects/`.

## Expected behavior

- Each course with distinct lecture and laboratory offerings uses explicit `-lec` and `-lab` course tags (`cmsc-124-lec`, `cmsc-124-lab`, `cmsc-125-lec`, `cmsc-125-lab`, `cmsc-131-lec`, `cmsc-131-lab`). Single combined electives (`cmsc-197-gdd`) keep their existing tag.
- Existing material filenames and article slugs stay unchanged so published `/articles/<slug>` URLs and PDF filenames do not break.
- `ACTIVE_COURSES` in `.github/workflows/build-and-publish.yml` activates the exact sections taught this term (`cmsc-124-lec,cmsc-124-lab,cmsc-131-lab`).
- `PLAYBOOK.md` documents the `-lec` / `-lab` course-tag convention.

## Acceptance criteria

- [x] All 96 `cmsc-124`, `cmsc-125`, and `cmsc-131` files in `RensMaterialDepot` are migrated to `-lec` or `-lab` tags with zero bare legacy tags remaining, preserving filenames/slugs and YAML validity.
- [x] `.github/workflows/build-and-publish.yml` sets `ACTIVE_COURSES: "cmsc-124-lec,cmsc-124-lab,cmsc-131-lab"`.
- [x] `PLAYBOOK.md` records the separate `-lec` / `-lab` course convention.
- [x] Board validator, Python tests, conflict-marker guard, and Jest suites pass.

## Verify

Run `tasks/validate_board.py`, `.github/utils` unittest, `check_conflict_markers.sh`, and `npm test`. On merge of `RensMaterialDepot` `staging` to `master`, verify that `feed-cmsc-124-lec.xml`, `feed-cmsc-124-lab.xml`, and `feed-cmsc-131-lab.xml` generate cleanly.

## Out of scope

- Renaming existing material filenames or `/articles/<slug>` URLs.
- Splitting single-component electives (`cmsc-197-gdd`).

## Started

Base commit: `1efb0c3` on `staging` (`Ren-s-Courses`), `a6c8c96` on `master` (`RensMaterialDepot`).

## Outcome

- Migrated 96 files in `WhiteLicorice/RensMaterialDepot` on `staging` (`b018686`, `96 insertions(+), 96 deletions(-)`):
  - `cmsc-124-lab` (28: 1 booking, `lab0..lab5` + `spec`, 20 projects), `cmsc-124-lec` (19: `act0`, `act3..act15`, `cs1`, `ps1..ps4`).
  - `cmsc-125-lab` (7: 1 booking, 2 FAQs, `lab0..lab3`), `cmsc-125-lec` (4: 1 midterm event, `ps1..ps3`).
  - `cmsc-131-lab` (35: 1 booking, `b1..b7`, `lab1..lab5`, 22 projects), `cmsc-131-lec` (3: `pd`, `ps1`, `sp`).
  - `cmsc-197-gdd` unchanged (36). Verified 0 bare `cmsc-124`/`cmsc-125`/`cmsc-131` tags remain.
- Updated `.github/workflows/build-and-publish.yml` `ACTIVE_COURSES` to `"cmsc-124-lec,cmsc-124-lab,cmsc-131-lab"` and documented the convention in `PLAYBOOK.md`.
- Verified board validator (`49` records), board tests (`9/9`), `.github/utils` Python tests (`68/68`), conflict-marker check (`0` markers), and Jest (`16/16` suites, `297/297` tests).
