Task 5 report: the verdict binding

Commit 1e555491. Files: tools/bench-packet/verdict.ts (117 lines), tests/bench-packet/verdict.test.ts. docs/schematic/verdicts.md and docs/known-gaps.md untouched.

Implemented
- boundFiles, assertBound, verdictQuote, approvalQuote per the brief.
- Slice mechanism: benchEntry() finds the line equal to the verbatim ENTRY_HEADING, refuses if absent or duplicated, and slices to the next line starting with "## " (a "### " does not end it). quoteFor(label) filters that slice for lines starting "- **<label>**", refuses on 0 or more than 1, then parses "(date): *"words"*" from that one line. verdictQuote and approvalQuote both call quoteFor; neither searches for a phrase, and neither relies on file-wide uniqueness. boundFiles also reads only inside the slice, in the "- **Sheets:**" block; a bare .kicad_pro name is resolved against the directory of the preceding full sheet path. It refuses unless exactly four path+sha256 pairs are found.
- Four distinct refusals (heading absent, heading duplicated, label line absent, label line duplicated), each stating what to fix and why it is not defaulted. No line numbers used as anchors.

TDD
RED: bun test tests/bench-packet/verdict.test.ts
  error: Cannot find module '../../tools/bench-packet/verdict.ts' from '.../tests/bench-packet/verdict.test.ts'
  0 pass / 1 fail / 1 error. Expected: the module did not exist.
GREEN: bun test tests/bench-packet/verdict.test.ts
  20 pass, 0 fail, 20 expect() calls. bun run typecheck (tsc --noEmit) clean.

Mutations (each applied to a saved copy of verdict.ts, restored from the saved copy afterwards; the suite is 20 pass again afterwards)
1. Heading-absent refusal disabled -> 2 fail: "verdictQuote refuses when the entry heading is reworded" and the approvalQuote twin. Received message: the "Verdict, verbatim" line is absent from the bench entry ... (Expected /heading.*absent|absent.*heading/). Without the control the reworded heading yields an empty slice, not a neighbour, but the wrong refusal is still caught.
2. Heading-duplicate refusal disabled -> 2 fail: "...refuses when the entry heading appears twice" (verdictQuote and approvalQuote). Expected /heading.*(more than once|duplicated)/, received the "line is absent" message.
3. Absent-line refusal disabled -> 2 fail: "refuses when the Verdict, verbatim line is absent" and the Approval twin. Received: the line "does not read ...: undefined".
4. Duplicated-line refusal disabled -> 2 fail: "refuses when the ... line is duplicated" (both labels). "Received function did not throw".
5. verdictQuote returns the approval line -> 4 fail: the verbatim-quote toEqual, "verdictQuote does not return the approval line's words" (Expected to not contain "approved", received "looks good means approved"), and the absent and duplicated tests for Verdict.

Other controls in the suite: each of the four files with an appended byte fails assertBound naming the path; a flipped hex digit in the parsed record fails; a changed .kicad_pro fails; a corrupted hash in the Sheets block makes boundFiles refuse on the count.

Self-review
- verdictQuote cannot return the approval phrase: it is selected by its own label inside the slice. Pinned by test and by mutation 5.
- A reworded heading refuses; it cannot select a neighbouring entry because the slice is only taken on an exact line match.
- No agent status words in code, tests or commit message. Imports are relative with extensions.
- Nothing built beyond the brief, except extra tests for the two heading refusals the ruling required.

Concerns
- ENTRY_HEADING is a long literal duplicated in the test file (test needs it to doctor a copy). If the owner's entry is retitled, both must change; the refusal message says so.
- The test fixture helper benchLine() reimplements the slice, which is deliberate so the controls do not trust the code under test.

Fix round 1
- Items 1-4 done. Tests added: "### inside the entry does not end the slice" (both quotes and boundFiles), a "### before the labelled line" test, a fifth-pair refusal, a bare .kicad_pro before any sheet refusal. Bare-name case now throws instead of building "/name". Escaped quotes removed from two messages.
- Mutations (verbatim from run): startsWith("#") -> 2 fail (the two ### tests); count check "< 4" -> 1 fail (fifth pair); bare-name refusal disabled -> 1 fail. Restored from saved copy; 24 pass, 0 fail, typecheck clean.
