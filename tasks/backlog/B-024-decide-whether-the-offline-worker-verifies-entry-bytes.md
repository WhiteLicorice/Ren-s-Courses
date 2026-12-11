# B-024 — Decide whether the offline worker verifies entry bytes

**Status:** DONE
**Severity:** Nice to have
**Source:** Codex `gpt-6.1-sol` review of B-010, 2026-11-11, finding F2. File `review-B-010.md` in the orchestrator scratchpad.
**Depends on:** B-010

## Impact

The offline worker checks that each required entry is present before it activates a snapshot. It does not check the bytes. B-010 adds a per-entry SHA-256 hash to the manifest, and the worker uses it only to compare two manifests. A cached entry with HTTP 200 and wrong bytes therefore passes, and B-010 copies it into each later snapshot. Before B-010, a new build fetched it again.

This ticket is `BLOCKED` because it needs an owner decision: does the worker hash each entry on the device? That costs CPU and battery on a phone for every install.

## Evidence

- Reviewer probe, confirmed by the reviewer and not repeated by the orchestrator: with equal hashes in both manifests and a previous `app.js` of HTTP 200 and body "wrong bytes", the install fetched only the manifest, and activation marked the snapshot ready with those bytes.
- The reviewer states that `master` has the same limit for a wrong HTTP 200 response from the network. The limit is older than B-010. B-010 adds the path that carries it forward.
- The Jest and Playwright fixtures use synthetic hashes that do not describe the response bodies. A digest check needs fixtures with real body hashes.

## Expected behavior

The owner picks one:

1. Keep presence checks only. Record the limit in `PLAYBOOK.md`, section Service Worker.
2. Verify the digest of each fetched entry, and trust a copied entry.
3. Verify the digest of every entry, copied or fetched, before activation.

## Acceptance criteria

- [x] The owner picks an option and this ticket records it.
- [x] For option 2 or 3: a failing test first, with fixtures that carry real body hashes. (N/A, owner picked option 1.)
- [x] `PLAYBOOK.md` records the contract.

## Verify

The JS gate, the full `npm run test:e2e`, and the Edge offline gate in `TESTING.md`.

## Out of scope

The status and content-type checks on a copied response. B-010 fixes those (review finding F1).

## Started

Base commit: `ae9d7f9` on `staging`.

## Outcome

Owner confirmed Option 1 on 2026-12-11 (KISS): keep presence, HTTP status, and content-type checks only, and do not hash cached or fetched response bodies on the device. Recorded the contract and rationale in `PLAYBOOK.md` under `## Service Worker`.

No service-worker code changed. Verified Jest (`16/16` suites, `297/297` tests), `tasks/validate_board.py` (`48` records), and `tasks` unit tests (`9/9`).
