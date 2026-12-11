# B-016 — Create the RensMaterialDepot repository and its read credential

**Status:** DONE
**Severity:** Should fix
**Source:** The owner, 2026-11-11. First step of the move of `Content` to a private repository.
**Depends on:** —

## Impact

The owner wants the course materials hidden. `WhiteLicorice/Ren-s-Courses` is public, so every Markdown file under `Content` is readable there, including a draft and a material dated after the build time. The site hides those. The repository does not.

B-017 and B-018 cannot start without a private repository and a credential that the build can read it with. Only the owner can create both. This ticket is `BLOCKED` for that reason.

## Evidence

- `gh repo view WhiteLicorice/Ren-s-Courses --json visibility` returned `PUBLIC`, with 1 fork. Run on 2026-11-11.
- `gh repo view WhiteLicorice/RensMaterialDepot` returned "Could not resolve to a Repository". The repository did not exist on 2026-11-11.
- `.github/workflows/build-and-publish.yml:31-35` checks out only this repository and its submodules. The default `GITHUB_TOKEN` cannot read another private repository. That limit is GitHub's documented behavior. Confirm it in the GitHub Actions documentation before you rely on it.

## Decisions already made

- The owner chose to keep the public history of RensCourses. Old materials stay readable in old commits. No ticket rewrites history or force pushes.
- The build pulls the depot with a checkout step, not a submodule. The owner asked for a `.gitkeep` inside `Content`, and a submodule would replace that folder with a gitlink.
- The credential is a read-only deploy key. It beats a personal access token because it reaches one repository only and cannot write.

## Human input

The owner does these steps. An agent does not create the key and never sees the private half.

1. Create the private repository `WhiteLicorice/RensMaterialDepot`. Leave it empty, with no README and no license file.
2. Run `ssh-keygen -t ed25519 -f depot_deploy_key -N ""` in a folder outside every repository.
3. Add `depot_deploy_key.pub` to RensMaterialDepot under Settings, Deploy keys. Do not allow write access.
4. Add the contents of `depot_deploy_key` to Ren-s-Courses under Settings, Secrets and variables, Actions. Name the secret `MATERIAL_DEPOT_DEPLOY_KEY`.
5. Delete both key files from the disk.
6. Set this ticket and its board row to `DONE`.

Do not paste the private key into chat, Git, or a task file.

## Acceptance criteria

- [x] `gh repo view WhiteLicorice/RensMaterialDepot --json visibility` returns `PRIVATE`.
- [x] `gh secret list --repo WhiteLicorice/Ren-s-Courses` lists `MATERIAL_DEPOT_DEPLOY_KEY`.
- [x] `gh api repos/WhiteLicorice/RensMaterialDepot/keys` lists one key with `read_only` true.

## Verify

Run the three commands above. They read names and flags only, never the secret value.

## Out of scope

- Any commit to the depot. B-017 does that.
- A second credential for a local machine. The owner's own GitHub login already reads the private repository.

## Started

2026-11-11 08:23. The owner authorized the orchestrator to create the repository. `gh repo create WhiteLicorice/RensMaterialDepot --private` ran. `gh repo view` returned `PRIVATE` and `isEmpty` true. Human input steps 2 to 5 (the deploy key and the secret) are still the owner's.

## Outcome

2026-11-11 08:40. The owner reported steps 2 to 5 done. The orchestrator ran the three Verify commands. `gh repo view` returned `PRIVATE`. `gh secret list` listed `MATERIAL_DEPOT_DEPLOY_KEY`. `gh api .../keys` listed one key, `depot_deploy_key`, with `read_only` true. All three acceptance criteria pass.

Not confirmed: that the secret holds the private half of that key. The first workflow run in B-018 confirms it.
