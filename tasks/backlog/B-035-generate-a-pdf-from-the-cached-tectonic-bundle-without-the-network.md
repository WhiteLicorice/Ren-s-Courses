# B-035 — Generate a PDF from the cached Tectonic bundle without the network

**Status:** DONE
**Severity:** Should fix
**Source:** The owner, 2026-11-11, and the orchestrator's offline test
**Depends on:** —

## Impact

The Tectonic bundle host rate-limits GET requests. It returned HTTP 429 for most of 2026-11-11. Any PDF whose fingerprint changed therefore cannot generate, locally or in CI, even when the machine already holds every resource the document needs. B-020 is held on exactly that: one PDF changed name and cannot generate.

The generator already points Tectonic at a cache. Tectonic 0.16.9 supports `--only-cached`. The generator does not pass it, so every run fetches the bundle index first and fails on 429.

## Evidence

Confirmed on 2026-11-11:

- `PdfGeneratorService.RunTectonicAsync` sets `TECTONIC_CACHE_DIR` to `<pipelineRoot>/artifacts/tectonic-cache` and runs `tectonic -X compile --untrusted --keep-logs --bundle <remote url> --outdir <work> <tex>` with no `--only-cached`. Trace: `SCRATCH/evidence-B-027/10-trace.txt`, confirmed independently by the orchestrator from the call chain.
- The worktree cache had a split layout: 843 files across `bundles/`, `formats/`, and a nested `tectonic/bundles/`, `tectonic/formats/`. The missing font `cmmi6.pfb` existed only in the nested tree.
- After `cp -rn tectonic/bundles/. bundles/` and the same for `formats/`, the cache held 845 files and `cmmi6.pfb` was present in the root tree.
- A manual run of `tectonic -X compile -C --untrusted --keep-logs --bundle https://data1.fullyjustified.net/tlextras-2022.0r0.tar --outdir <tmp> document.tex` with `TECTONIC_CACHE_DIR` at the cache root compiled the previously failing `cmsc-124-lab0` document to a 1,209,483-byte PDF, exit 0. No network request was needed.
- `tectonic -X compile --help` lists `-C, --only-cached` after the `compile` subcommand. The flag before `-X` is rejected.

## Expected behavior

1. The generator can run Tectonic with only cached resources when asked. The default behavior does not change, so a cold CI run still fetches.
2. A cache directory can be shared by every worktree on one machine through one documented setting.
3. A CI run with a warm cache generates a changed PDF with no request to the bundle host.
4. An incomplete cache fails with a message that names the missing resource, not a bare Tectonic exit.

## Acceptance criteria

- [x] The new options and their defaults are recorded.
- [x] A test asserts that `--only-cached` is passed when the option is set and absent when it is not.
- [x] An offline run generates the `cmsc-124-lab0` PDF with the bundle host unreachable.
- [x] An incomplete cache fails and names the missing resource.
- [x] The change lands in `RensMarkdownTemplates` first with its own tests. The site pin then advances.
- [x] `PLAYBOOK.md` and `TESTING.md` describe the shared cache and the offline run.

## Verify

Run the generator gate in `RensMarkdownTemplates`. Then, in a site worktree with the shared cache, remove the network path to the bundle host (invalid host or no DNS) and run one production build. It must generate the changed PDF with `0 unavailable`.

## Out of scope

- The deploy behavior when a PDF cannot generate. B-025 owns it.
- The workflow cache path. B-027 owns it.
- A mirror of the full bundle.

## Started

2026-11-11, branch `b-035-offline-tectonic` in a clone of `RensMarkdownTemplates`, base `400b90b`.

## Outcome

DONE 2026-11-11. Two commits on `RensMarkdownTemplates` master, pushed in `400b90b..63c19f2`: `5a7922a feat: render from the cached Tectonic bundle only` and `63c19f2 fix: name the missing Tectonic resource on failure`. The site pin advanced in `4349d95 meta: bump markdown templates`.

Settings:

- `PdfGeneratorOptions.OnlyCachedTectonic`, default false.
- `PdfGeneratorOptions.TectonicCacheDirectory`, default null, which keeps the computed path.
- `PDF_TECTONIC_ONLY_CACHED=1`, parsed as exactly `1` or case-insensitive `true`. Other values, including padded ones, do not enable it.
- `PDF_TECTONIC_CACHE_DIR` sets the cache directory. The option wins over the environment. A relative path resolves against the process's current directory.

Behavior: the flag is passed as `--only-cached` after `compile`. Defaults keep the old fetching behavior. An incomplete cache fails and names the missing resource.

Review:

- Round 1 FAIL: the diagnostic did not name the missing font, and the README promised no fetch for a cold cache. Both were confirmed from saved evidence.
- The executor added a failing test first with 120 warning lines. The diagnostic now reads full stderr and names `cmmi6.pfb` in both the warning and the final message.
- Seven service-level tests with a recording runner cover the flag, the cache environment, precedence, and relative-path resolution. The suite went from 123 to 144.
- Round 2 PASS on the delta.

Proofs:

- Offline render of `cmsc-124-lab0` from an 845-file merged cache through the unroutable proxy `127.0.0.1:9`: exit 0, 1,209,483 bytes, `0 unavailable`.
- Incomplete cache: exit 1, and both the warning and the manifest diagnostic name `cmmi6.pfb`.
- Orchestrator re-run: 143 of 144 without the cache pin, because one test performs a real generation and the bundle host returned 429. With `PDF_TECTONIC_ONLY_CACHED=1` and the cache pinned, 144 of 144, exit 0.
- The fresh migration deploy used the ordinary path with the host reachable and generated the changed PDF (`1 gen, 0 unavailable`). The offline path remains for the next outage.

Limits:

- `--only-cached` still asks for the bundle index on a cold cache and fails when the host is unavailable. The README now says so. A complete cache is the prerequisite.
- The resource name comes from a heuristic over Tectonic's stderr. A resource that Tectonic names in another form may not appear.
- No full bundle mirror is provided.
