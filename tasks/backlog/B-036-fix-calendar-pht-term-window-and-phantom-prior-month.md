# B-036 — Fix calendar PHT term window and phantom prior month

**Status:** DONE
**Severity:** Must fix
**Source:** Ponytail audit of 2026-12-11 at commit 04e2d00 (Finding #1)
**Depends on:** —

## Impact

With `TERM_START="2026-08-01"`, `Calendar.razor` displays `Jul 31, 2026` as the semester start date and renders an empty July 2026 month before August, while `HolidaysProvider` inclusive `<=` leaks the next day's holiday.

## Evidence

- `Components/Pages/Calendar.razor:19-21,266-269`: reads raw UTC `BuildTimeProvider.TermStart`/`TermEnd` instead of Philippine Time (PHT).
- `Services/CalendarEventProvider.cs:28-39`: passes UTC bounds into `HolidaysProvider.GetHolidaysForRange`.
- `Services/HolidaysProvider.cs:57-62`: uses inclusive `h.Date <= end` on an exclusive end boundary.

## Expected behavior

Calendar displays the exact PHT term start/end dates, generates only the months inside the PHT term window, and excludes holidays on or after the exclusive end instant.

## Acceptance criteria

- Expose `LocalTermStart` and `LocalTermEnd` on `BuildTimeProvider`.
- Update `Calendar.razor` and `CalendarEventProvider.cs` to use PHT bounds.
- Change `HolidaysProvider.cs:60` to `h.Date < end`.
- Add bUnit / unit tests pinning `TERM_START=2026-08-01` (no phantom July month, exact Aug 1 start).

## Verify

- `dotnet test`

## Out of scope

Calendar UI redesign or holiday dataset changes.

## Started

Not recorded.

## Outcome

Merged `task/B-036` onto `staging` (`bc80f73`): converted term bounds to PHT (`BuildTimeProvider.LocalTermStart`/`LocalTermEnd`) in `Calendar.razor` and changed `HolidaysProvider` end bound to exclusive `<`, with synthetic xUnit/bUnit tests.
