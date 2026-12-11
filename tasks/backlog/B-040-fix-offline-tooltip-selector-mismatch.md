# B-040 — Fix offline tooltip selector mismatch in NavMenu

**Status:** TODO
**Severity:** Must fix
**Source:** Impeccable audit of 2026-12-11 at commit 04e2d00 (Finding N-01)
**Depends on:** —

## Impact

In production, the visible offline status tooltip never updates from its SSR `updating` copy because `NavMenu.razor:23` omits `data-offline-tooltip`, contradicting `aria-label` and blocking `B-009`.

## Evidence

- `Components/Layout/NavMenu.razor:23`: `<span id="offline-status-tooltip" class="offline-status-tooltip" role="tooltip">` omits `data-offline-tooltip`.
- `wwwroot/js/site.js:106-107`: queries `badge.querySelector('[data-offline-tooltip]')`, returning `null` in production.

## Expected behavior

The visible offline tooltip updates accurately for `ready`, `updating`, `error`, and `unsupported` states in production.

## Acceptance criteria

- Add `data-offline-tooltip` to `#offline-status-tooltip` in `NavMenu.razor:23` and add `#offline-status-tooltip` fallback in `site.js:106`.
- Add a bUnit test asserting `NavMenu` emits `data-offline-tooltip` and a Jest test verifying tooltip updates.

## Verify

- `npm test`
- `dotnet test`

## Out of scope

Touch interaction reveal behavior (tracked by `B-009`).

## Started

—

## Outcome

—
