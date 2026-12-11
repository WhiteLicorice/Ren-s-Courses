# B-039 — Remove or pin third-party keepandroidopen.org script

**Status:** DONE
**Severity:** Must fix
**Source:** Ponytail audit of 2026-12-11 at commit 04e2d00 (Finding #5)
**Depends on:** —

## Impact

Every online page load executes unpinned remote JavaScript from `keepandroidopen.org` with no SRI `integrity` hash and no CSP header, exposing the site origin and offline Cache Storage to third-party compromise.

## Evidence

- `wwwroot/js/site.js:405-413`: `loadAndroidBanner()` injects `<script async src="https://keepandroidopen.org/banner.js?id=header&hidebutton=off">` without `integrity` or `crossOrigin`.

## Owner decision (2026-12-11)

Self-host the `keepandroidopen.org/banner.js` script locally under `wwwroot/js/` (no unpinned remote third-party script execution at runtime), with tests verifying no remote script URL is injected.

## Expected behavior

The site executes no unpinned third-party JavaScript. The banner is either self-hosted statically, vendored locally, or removed per owner preference.

## Acceptance criteria

- Replace or remove the unpinned remote script injection in `wwwroot/js/site.js`.
- Update `wwwroot/js/__tests__/` to verify no unpinned external script tag is injected.

## Verify

- `npm test`

## Out of scope

Full Netlify CSP header rollout.

## Started

Not recorded.

## Outcome

Merged `task/B-039` onto `staging` (`1c8e5b0`): self-hosted `wwwroot/js/keepandroidopen-banner.js` and updated `site.js` to load locally with base-URI resolution. 7 new Jest tests passing.
