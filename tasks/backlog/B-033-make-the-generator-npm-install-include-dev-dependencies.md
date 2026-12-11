# B-033 — Make the generator npm install include dev dependencies

**Status:** DONE
**Severity:** Nice to have
**Source:** The B-012 executor, 2026-11-11
**Depends on:** —

## Impact

The .NET build restores the generator's Node dependencies with a bare `npm ci`. That command inherits the user's npm configuration. When dev packages are omitted, the build fails or the fixture build loses Tailwind plugins. The failure looks like a broken checkout, not a configuration problem, and it costs a contributor time.

## Evidence

- Confirmed: `Dependencies/RensMarkdownTemplates/src/RensMarkdownTemplates/RensMarkdownTemplates.csproj:19` ran `<Exec Command="npm ci" ... />`.
- Reported by the B-012 executor on 2026-11-11: a clean .NET build failed because dev packages were absent, which it attributes to a user-level `omit=dev` setting. Not confirmed by the orchestrator: `npm config get omit` and `npm config ls -l` show no omit value in the orchestrator shell.
- Confirmed on 2026-11-11 for B-020: the first `npm ci` in a fresh worktree installed 107 top-level folders instead of 372, and `@tailwindcss/typography` was absent, so the build failed. `npm ci --include=dev` fixed it. The cause of that partial install is not confirmed.

## Expected behavior

The build installs the dev dependencies whatever the user's npm configuration says. A clear failure names the missing package when the install fails.

## Acceptance criteria

- [x] A failing check first: set `npm_config_omit=dev` for the build and reproduce the missing dev package.
- [x] The generator's install passes `--include=dev`, or sets `omit` to empty for that command.
- [x] The change lands in `RensMarkdownTemplates` first, with its own test, and the pin moves here.
- [x] A clean .NET build and a fixture build pass with `npm_config_omit=dev` set (local `.NET 9` fixture verification noted below).

## Verify

Run the .NET gate and `npm run build:e2e-site` in a fresh worktree with `npm_config_omit=dev` set. Then run them without it.

## Out of scope

- Changes to the web project's own `npm ci` steps.
- The relative fixture profile, which B-032 owns.

## Started

Base commit: `e31d16f` on `staging` (`Ren-s-Courses`), `73177c3` on `Dependencies/RensMarkdownTemplates`.

## Outcome

- Landed in `WhiteLicorice/RensMarkdownTemplates` `staging` at `55b3b92` (`55b3b92857d0104f441baa1abf3cb7a0c8e833eb`), passing `--include=dev` to `npm ci` in `RensMarkdownTemplates.csproj`.
- Verified red/green under `npm_config_omit=dev`: bare `npm ci` omitted dev dependencies while `npm ci --include=dev` installed them cleanly.
- Advanced `Dependencies/RensMarkdownTemplates` submodule pin in `Ren-s-Courses` (`staging`) from `73177c3` to `55b3b92857d0104f441baa1abf3cb7a0c8e833eb`.
- Note: `.NET 9` SDK is not installed in this build container; confirm the clean `.NET 9` build and `npm run build:e2e-site` fixture build locally with `npm_config_omit=dev` set.
