# B-062 — Wave 6 UI aria-label and calendar tabindex polish nits

**Status:** DONE
**Severity:** Nice to have
**Source:** Wave 6 Impeccable UI, CSS, Razor, and accessibility audit on 2026-12-11.
**Depends on:** —

## Impact

Two minor accessibility polish items remain in Razor markup: a redundant `aria-label` alongside an explicit `<label>` on the theme `<select>`, and `tabindex="0"` on non-interactive calendar event `<div>` elements without a focus-triggered tooltip.

## Evidence

- `Components/ThemeSwitcher.razor:7-10`: Uses both `<label for="@SelectId" class="sr-only">Color theme</label>` and `aria-label="Color theme"`.
- `Components/Pages/Calendar.razor:163-170`: Adds `tabindex="0"` to a non-interactive `.calendar-event` `<div>` that relies on native `title` text.

## Expected behavior

- Remove the redundant `aria-label="Color theme"` from `Components/ThemeSwitcher.razor` and rely on the associated `<label>`.
- Remove `tabindex="0"` from the non-interactive calendar event `<div>` or replace it with an accessible focus-visible tooltip.

## Acceptance criteria

- Both Razor accessibility polish items are updated with no regressions in bUnit or Playwright suites.

## Outcome

Resolved and verified on the `backlog` branch on 2026-12-11.
