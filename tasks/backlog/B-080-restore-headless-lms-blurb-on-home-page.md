# B-080 — Restore headless LMS lead blurb on landing home page

**Status:** DONE
**Severity:** Must fix
**Source:** Owner spot-check request on 2026-12-12
**Depends on:** —

## Impact

Commit `84ebcd9` replaced `@WebsiteKeys.BlogLead` on the landing home page (`Components/Pages/Blog.razor:26`) with `Materials for A.Y. @_academicYearLabel.`. The owner wants the original `"Ren's Courses is a headless Learning Management System..."` blurb restored on the landing home page.

## Evidence

- `Components/Pages/Blog.razor:25-27` currently renders `Materials for A.Y. @_academicYearLabel.`.
- `Program.cs:343` already defines `WebsiteKeys.BlogLead = "Ren's Courses is a headless Learning Management System designed for CS units I handle under the University of the Philippines Visayas, Division of Physical Sciences and Mathematics."` (configurable via `appsettings.json` at `Program.cs:101`).

## Expected behavior

1. Replace `Materials for A.Y. @_academicYearLabel.` in `Components/Pages/Blog.razor:26` with `@WebsiteKeys.BlogLead`.
2. Remove the unused `_academicYearLabel` field and `GetAcademicYearLabel` helper from `Components/Pages/Blog.razor` if no longer referenced there (keeping `/materials` unchanged).
3. Add/update unit and E2E tests to assert `@WebsiteKeys.BlogLead` renders on `/`, and keep `TESTING.md` test counts accurate.

## Acceptance criteria

- [x] `Components/Pages/Blog.razor` renders `@WebsiteKeys.BlogLead` on `/`.
- [x] No unused fields, helpers, or compiler warnings remain in `Components/Pages/Blog.razor`.
- [x] `.NET` build has 0 warnings and 0 errors, and all `.NET`, `JS`, and relevant E2E tests pass.
- [x] `TESTING.md` reflects exact live test counts.

## Verify

```bash
dotnet build tests/Ren.Courses.Tests/Ren.Courses.Tests.csproj --no-incremental
dotnet test tests/Ren.Courses.Tests/Ren.Courses.Tests.csproj --no-build
npm test
python3 -B tasks/validate_board.py && python3 -B -m unittest discover -s tasks -p "test_*.py"
```

## Out of scope

- Removing course description, prerequisites, and item count from home accordions (tracked in `B-079`).
- Changing the `/materials` page subtitle.

## Started

2026-12-12 on branch `feat/b-080-restore-blog-lead` (base `67b59355fd80cb04c2c7a95363a25a9c1f6af7de`).

## Outcome

Completed on `feat/b-080-restore-blog-lead` (`16ed3b2`), verified by independent review (`VERDICT: PASS`), and fast-forward merged into `backlog`. Restored `@WebsiteKeys.BlogLead` on `/` in `Components/Pages/Blog.razor`, removed unused `_academicYearLabel` and `GetAcademicYearLabel`, updated `BlogPageTests.cs` and `tests/e2e/home.spec.js`, and synced `TESTING.md` (`521` .NET tests: `515` passing, `6` skipped).
