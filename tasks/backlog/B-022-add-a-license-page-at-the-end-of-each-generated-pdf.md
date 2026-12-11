# B-022 — Add a License page at the end of each generated PDF

**Status:** DONE
**Severity:** Should fix
**Source:** The owner, 2026-11-11: "modify RensMarkdownTemplates to include a License page at the end, mirroring the LICENSE of RensCourses, since I want to be clear to other faculty and students what is allowed and what isn't."
**Depends on:** B-018

## Impact

A student or a faculty member who holds a downloaded PDF cannot see the terms. The terms live only in `LICENSE.md` of the RensCourses repository. A License page at the end of each PDF carries them with the document.

The work happens in `D:\Creative Corner\Projects\Software\RensMarkdownTemplates`, not in RensCourses. This board tracks it because RensCourses is a consumer.

## Evidence

Read on 2026-11-11.

- `templates/default/template.latex:364` is `\end{document}`. `templates/default` is the only template folder.
- B-018 corrects `LICENSE.md` in RensCourses for the move of the materials. This ticket depends on it, so that the template mirrors the corrected text.
- `LICENSE.md` in RensCourses has six sections. Section 2, "Course Materials", states what a reader may and may not do with a material. Sections 3 and 4 cover the website source code and its third-party components.
- `LICENSE.md` in RensMarkdownTemplates is a different text. It covers the pipeline software and the institutional assets. It is not the text to mirror.
- The standalone checkout is stale. Its `master` is at `2ea717b`. `git ls-remote origin master` returned `2d2b29e`, two commits later. Its `git status -sb` showed no difference only because nobody fetched. Run `git pull --ff-only` before any edit.
- `PLAYBOOK.md:106` in RensCourses: the template folder is part of each PDF fingerprint. A template change regenerates every PDF once. That is expected here.
- The second consumer, `D:\Courses\RensMaterials`, uses the same template. Its recent commits assemble duplex handouts, for example `303b2e48`. One more page changes the page count of a duplex handout.

## Expected behavior

Every PDF from the default template ends with one new page, titled "License". The page starts on a new page after the last content and after any appendix. It carries the text of RensCourses `LICENSE.md` as of the day of the work, set in the document's own fonts.

The text is a copy inside RensMarkdownTemplates. The generator must not read a file from the consumer, because RensMaterials has no such file at a known path.

## Points the owner confirmed (2026-12-11)

- **Sections:** Include only the sections of `LICENSE.md` relevant to course materials (sections 1, 2, 5, and 6, omitting website source-code sections 3 and 4).
- **Toggle:** Default to **always on** (exams and duplex handouts use handrolled LaTeX rather than this renderer), and provide an opt-out frontmatter flag (for example `pdf.variables.omitLicense: true`, which `PdfGeneratorService.cs:506-515` already forwards to Pandoc as `-Mpdf.variables.omitLicense=true`).

## Acceptance criteria

- [x] A failing test exists first. It renders a fixture and asserts that the LaTeX or the PDF text ends with the License heading and one sentence from section 2. Record the red output.
- [x] A test fails when the copied text and a stored checksum of the mirrored `LICENSE.md` disagree, or the README states the manual step that keeps the copy in step. Choose one and say which.
- [x] The page appears once, as the last page, for a short document and for a document with a landscape section and a long table.
- [x] The page footer and the page number follow the rest of the document.
- [x] The repository's own test suite passes against the baseline in `Started`.
- [x] `tests/fixtures/mermaid.md` renders through the CLI, and the output starts with `%PDF-`. The README of the repository names this check.
- [x] The README of RensMarkdownTemplates describes the License page.

## Verify

Run the test command that the RensMarkdownTemplates README names. Render one real material with the CLI and open the last page. State that you read the rendered page, not only the LaTeX. Stop before the commit and the push, and get the owner's yes. Ask the owner whether the commit gets a tag. The last tag is `v1.0.1`.

## Out of scope

- The pin updates in the consumers. B-023 does that.
- Any change to `LICENSE.md` in either repository.
- A License page on the website.

## Started

Base commit: `e31d16f` on `staging` (`Ren-s-Courses`), `73177c3` on `Dependencies/RensMarkdownTemplates`.

## Outcome

- Landed default-on License page (sections 1, 2, 5, and 6 of RensCourses `LICENSE.md`, with opt-out via `pdf.variables.omitLicense: true`) in `WhiteLicorice/RensMarkdownTemplates` `staging` at `55b3b92` (`55b3b92857d0104f441baa1abf3cb7a0c8e833eb`).
- Advanced `Dependencies/RensMarkdownTemplates` submodule pin in `Ren-s-Courses` (`staging`) to `55b3b92857d0104f441baa1abf3cb7a0c8e833eb`.
- Verified `RensMarkdownTemplates.Tests` under `.NET 9` (`173 passed, 0 failed, 0 skipped`).
- Rendered and visually inspected five PDFs through `RensMarkdownTemplates.Cli` using pinned Pandoc 3.10 and Tectonic 0.16.9: a short synthetic fixture (2 pages, License once on page 2), a portrait plus 50-row landscape long-table fixture (8 pages, License once on portrait page 8), `tests/fixtures/mermaid.md` (2 pages, starts with `%PDF-`, License once on page 2), a real material (`cmsc-125-lab0.md`, 5 pages, License once on page 5), and an opt-out fixture with `pdf.variables.omitLicense: true` (1 page, License omitted). Running headers, sequential page numbers, and the institutional footer matched body pages on every inspected page.
