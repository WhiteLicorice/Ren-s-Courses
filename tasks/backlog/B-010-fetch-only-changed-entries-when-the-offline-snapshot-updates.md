# B-010 — Fetch only changed entries when the offline snapshot updates

**Status:** DONE
**Severity:** Should fix
**Source:** `audits/ponytail-audit.md` finding 15.
**Depends on:** —

## Impact

Each new site build makes every returning phone download the whole offline snapshot again, PDFs included. Students on mobile data pay for it. B-001 changes the script bytes, so it causes one such download for every returning reader.

## Evidence

- `Offline/service-worker.template.js:228-256`: `installSnapshot` opens a cache named after the build ID. For a new build it deletes that cache, then fetches every missing resource. Nothing copies an unchanged entry from the previous snapshot. Confirmed by file read.
- The local `output/offline-manifest.json` lists 68 routes and 107 assets. The 53 PDFs total 10.43 MB (orchestrator measurement). The audit reports 15.7 MB for the whole snapshot. The orchestrator could not resolve 39 route paths to files, so the total is unconfirmed.
- `PLAYBOOK.md`, section Service Worker, records why the snapshot is immutable and complete. Commit `bfc6df8` replaced a browser-discovered cache with this design. Read both before you propose a change.

## Expected behavior

Decision: the owner chose option 2 on 2026-11-10. The options were:

1. Keep the present behavior. Rejected: every build costs each returning phone the whole snapshot.
2. Copy unchanged entries from the previous snapshot into the new one, and fetch only what changed. Chosen.
3. Cache PDFs on demand. Rejected: offline readers lose PDFs that they never opened.

After a new build, `installSnapshot` copies each entry whose content did not change from the previous snapshot cache into the new cache. It fetches only the entries that changed or are new. The new snapshot is still complete and still validated before activation. The old snapshot is still deleted after activation.

The manifest must let the worker tell which entry changed. A build ID alone cannot. Read `Services/OfflineBundleGenerator.cs` first and find out whether the manifest already carries a per-entry hash. If it does not, add one. Never copy an entry on a URL match alone, because a page keeps its URL when its content changes.

## Acceptance criteria

- [x] The owner picks an option and the ticket records it. Option 2, 2026-11-10.
- [x] A test proves that a second build with one changed page fetches only the changed entries.
- [x] A test proves that an entry whose content changed under the same URL is fetched, not copied.
- [x] A first visit with no previous snapshot still installs the complete snapshot.
- [x] `PLAYBOOK.md`, section Service Worker, records the new update path.
- [x] The Edge offline gate in `TESTING.md` passes.

## Verify

`npx playwright test tests/e2e/edge-cases.spec.js --project=msedge --workers=1`, plus the full `npm run test:e2e`.

## Out of scope

On-demand PDF caching (option 3).

## Started

2026-11-11 08:28. DeepSeek V4.1 Flash executor in `cmdc`, orchestrated by Claude. Base commit `c13f018`, clean tree. The executor records the gate baseline in its report.

## Outcome

2026-11-11 10:59. Three commits are on `master` and pushed to `origin/master` (fast-forward from `7b1f481` to `9986bbf`): `33d3c46` "fix: fetch only changed offline snapshot entries", `8fff90b` "fix: reject unusable copied offline entries", `9986bbf` "docs: use active voice for the offline build ID".

The manifest moved to schema 2 with a SHA-256 hash for each entry. The worker copies an entry from the previous snapshot only when both manifests give the same hash and the cached response passes the same checks as a fetched response. An installed reader with a schema 1 snapshot gets one full fetch on this rollout.

Merge review, Codex `gpt-6.1-sol` medium, second review, `VERDICT: PASS`:

- Copied and fetched responses pass through one shared admission check and one normalization. Four targeted cases fail before the fix and pass after it.
- Healthy unchanged entries need no network fetch. A changed URL and a first install keep direct tests.
- No copy happens on a URL match alone. The generator hashes the final file bytes, and the hash keys match the stamped asset URLs.
- No existing assertion got weaker.

The first review returned FAIL: a copied response skipped the status and content-type checks, so a cached HTTP 503 could activate. Commit `8fff90b` fixes it.

Final gates on the rebased head `9986bbf`, each with exit 0: Jest 255, .NET 219, Python 11, fixture build with `0 unavailable`, Playwright 316, Edge offline 26. The orchestrator read each saved output.

Limits:

- One earlier full run, before the rebase, exited 1 with two Firefox timeouts (`calendar.spec.js:145`, `home.spec.js:67`). Both specs passed alone, and the final full run passed. The reviewer called them probable flakes with the cause unconfirmed.
- The worker checks presence and response status, not bytes. See B-024.
- The test for an opaque response uses a synthetic response. No browser test seeds a damaged previous cache.
- The byte saving on a real phone was not measured. The tests count requests.
- The fixture PDF in each gate build was a cache hit. The ticket changes no PDF input.
- CI ran locally only.
- Only the owner can confirm an installed reader on a device: offline reopening, and a real update after the next build.
