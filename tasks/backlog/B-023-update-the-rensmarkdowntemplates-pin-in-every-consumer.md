# B-023 — Update the RensMarkdownTemplates pin in every consumer

**Status:** TODO
**Severity:** Should fix
**Source:** The owner, 2026-11-11: "Bump all pins in all repositories on my machine that use RensMarkdownTemplates for it."
**Depends on:** B-022

## Impact

A consumer builds with the commit that its submodule pins. The License page from B-022 reaches no PDF until each consumer moves its pin.

## Evidence

Read on 2026-11-11.

- A search for `.gitmodules` files that name `RensMarkdownTemplates` found two consumers. The search covered `D:\` and `C:\Users\Ren` to a depth of six folders, without `node_modules` and `AppData`. A repository deeper than that, or on another drive, is not covered. Run the search again before you call the list complete.

| Consumer | Submodule path | Pin | Remote |
| --- | --- | --- | --- |
| `D:\Creative Corner\Projects\Software\RensCourses` | `Dependencies/RensMarkdownTemplates` | `2d2b29e` | `WhiteLicorice/Ren-s-Courses`, public |
| `D:\Courses\RensMaterials` | `Shared/Dependencies/RensMarkdownTemplates` | `2d2b29e` | `WhiteLicorice/Ren-s-Materials`, private |

- `D:\Creative Corner\Projects\Software\RensMarkdownTemplates` is the standalone checkout of the dependency. It is not a consumer.
- RensMaterials had four modified files on 2026-11-11, all under `CMSC 131/Lecture/le1/`. They belong to other work. Do not stage them, and do not revert them.
- RensMaterials has its own `AGENTS.md`, and its `README.md:249` gives its pin procedure. Read both before you work there.
- `PLAYBOOK.md:28` in RensCourses records the pin `2d2b29e` beside a measurement. `PLAYBOOK.md:41` says to trust `git submodule status`, not the note.
- The RensMarkdownTemplates README, section "Updating consumer pins", says: push the pipeline commit first, then move each pin and run that consumer's documented build.

## Expected behavior

Both consumers pin the pushed commit from B-022. Each consumer's own build passes with it. Each consumer gets one commit that changes the gitlink and any document that names the pin.

## Acceptance criteria

- [ ] The B-022 commit is on GitHub. `git ls-remote https://github.com/WhiteLicorice/RensMarkdownTemplates.git master` prints its hash.
- [ ] `git submodule status` in each consumer prints that hash with no `+` prefix.
- [ ] RensCourses: every gate in `TESTING.md` passes against the baseline in `Started`. One production build regenerates the PDFs, and the last page of one PDF is the License page.
- [ ] RensMaterials: the build that its README documents passes, and the last page of one PDF is the License page. Report each duplex handout whose page count changed.
- [ ] Each commit stages the submodule path and the touched documents only. The four modified files in RensMaterials stay unstaged.
- [ ] `PLAYBOOK.md` in RensCourses does not state a pin that disagrees with `git submodule status`.

## Verify

In each consumer:

```
git -C <submodule path> fetch origin
git -C <submodule path> checkout <B-022 hash>
git submodule status
```

Then run that consumer's gates and build. Open one regenerated PDF and read its last page. Stop before each commit and each push, and get the owner's yes. The rollback for each consumer is `git revert` of its one commit.

## Out of scope

- Any change inside RensMarkdownTemplates.
- The regeneration of committed PDF files in RensMaterials, unless its README makes that part of the pin procedure. Ask the owner if the README does not say.

## Started

Not started.

## Outcome

Not started.
