# B-030 — Make the content guard check more than one Markdown file

**Status:** DONE
**Severity:** Nice to have
**Source:** Codex review of B-018, 2026-11-11, finding 3.
**Depends on:** B-018

## Impact

The deploy workflow runs `.github/utils/check_content.sh` after it clones the material depot. The guard passes when one Markdown file exists below `Content/Materials`. A damaged depot commit, for example one that lost `FAQs` or all real materials but kept a `README.md`, passes the guard and deploys a damaged site.

## Evidence

- Confirmed by the reviewer on the B-018 branch at `d018143`: `.github/utils/check_content.sh:9` counts any Markdown file below `Content/Materials`. A scratch folder that held only `Content/Materials/README.md` passed with exit 0.
- The absent, empty, and text-only cases failed with exit 1, as intended.
- The script uses `set -eu` without `pipefail`. A partial `find` error can pass when some files stay readable.
- Inferred: a successful checkout gives the complete tree of the depot commit. The guard is enough for the missing-checkout case of B-018.

## Expected behavior

The guard fails when an expected content folder is absent, or when no material with valid frontmatter exists. It does not hold a fixed count of materials.

## Acceptance criteria

- [ ] A shell test gives the guard a lone unrelated Markdown file, and the guard fails. Record the red run against the current script.
- [ ] The guard requires the folders `Bookings`, `Events`, `FAQs`, `Materials`, and `Projects`, and one material with frontmatter.
- [ ] The guard passes on the real depot clone.
- [ ] B-020 changes the layout of `Materials`. The guard works with the nested layout.

## Verify

Run the guard against scratch folders for each case, and against the depot clone.

## Out of scope

A check that an intended deletion in the depot was correct.

## Started

2026-12-11

## Outcome

Implemented in Wave 2 on branch `staging` (verified via Jest + Python + board gates, ready for local `dotnet test` and `npm run test:e2e`).
