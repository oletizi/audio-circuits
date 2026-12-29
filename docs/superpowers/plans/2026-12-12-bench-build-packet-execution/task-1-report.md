Task 1 report: markdown renderer and slices

Implemented tools/bench-packet/markdown.ts (about 230 lines) exporting renderMarkdown, renderSlice, renderExcept. Closed set: h1, h2, paragraphs, pipe tables (plain-dash separator, equal cell counts), ordered lists with lazy continuation, bullets, bold, inline code. Refuses with path:line and construct name: fenced code, link, image, blockquote, italic, raw HTML, heading level 3+, unmatched backtick or bold, malformed tables, duplicate ## headings. Absent slice headings throw naming the heading (in both renderSlice and renderExcept). Blank cells emit class="writable".

Tests: tests/bench-packet/markdown.test.ts, the brief's five tests verbatim plus two more (list continuation and inline; refusal at line 7, preamble placement). Both committed BENCH.md files render without throwing.

TDD evidence
RED: bun test tests/bench-packet/markdown.test.ts with the implementation moved aside: "Cannot find module '../../tools/bench-packet/markdown.ts'", 0 pass, 1 fail (expected: the functions do not exist).
GREEN: same command: 7 pass, 0 fail, 25 expect() calls. bun run typecheck: clean.

Files: tools/bench-packet/markdown.ts, tests/bench-packet/markdown.test.ts.

Notes: the brief's "Consumes" list from guide-page.ts is unused; tables are built locally because tableWithHead adds a checkbox header column and escapes away bold/code. tools/guide untouched. Plain underscores in prose are not refused. Raw HTML detection is `<` followed by a letter, / or !. renderSlice/renderExcept parse the whole file first, so an unsupported construct in any section refuses.

Fix round 1

Changes in tools/bench-packet/markdown.ts (now 256 lines): refuseHiddenOpener refuses, in paragraph and list-item continuation lines and at paragraph start, any line whose trimmed form is a bullet, ordered item, table row, heading, fence, blockquote, horizontal rule or setext underline, a "+ " or "* " marker, or an "N) " marker; a paragraph start with 4 spaces or a tab refuses as an indented code block; a second h1 refuses.

Covering tests (tests/bench-packet/markdown.test.ts): "structure hidden by indentation or continuation is refused, not flattened" (13 rows), "a second h1 is refused so no block is filed under the wrong section", "each remaining refusal names its line and construct" (duplicate ## heading, unmatched backtick, unmatched bold, heading level 3, non-plain separator, cell-count mismatch, missing outer pipe), "a whitespace-only table cell trims to empty and is writable". Every row asserts both the path:line and the construct name.

Command: bun test tests/bench-packet/markdown.test.ts
Output: 11 pass, 0 fail, 69 expect() calls. bun run typecheck: clean.
Guard check: with the refuseHiddenOpener match and the second-h1 check disabled, 2 tests failed (the hidden-structure test and the second-h1 test), then the file was restored and 11 pass again. The other refusal rows each name a construct that only their own guard produces.
