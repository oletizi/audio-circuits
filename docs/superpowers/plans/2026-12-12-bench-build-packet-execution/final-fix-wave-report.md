Final fix wave report

Commits: 9bf15307 (spec record), c2c87931 (execution record), 2de04678 (R13 notes), efdbbc57 (tests, tools).

Verification (verbatim tails): `bun run typecheck` printed `$ tsc --noEmit` with no errors. `bun test tests/bench-packet/ tests/circuits/bench-parts-tables.test.ts`: 166 pass, 0 fail, 618 expect() calls, 11 files. `make bench-packet`: build/packet/bench-packet.pdf, 15 pages.

Item 1. Both owner questions appended to "What this design does not settle" in the spec, as records with file and line, no recommendation beyond naming the one-line amendment for (a). Neither BENCH.md touched.

Item 2. Execution record copied (not moved) to docs/superpowers/plans/2026-12-12-bench-build-packet-execution/: progress.md, task-1..8 briefs and reports, deferred-findings.txt, rulings.txt, README.md (written with Write). No review diffs. The task-N-commitmsg/msg files were not copied (not on the list).

Item 3. Chose the pointer option. Both notes now say the other circuit has an R13 with a different value, check against the parts table, label physically. No transcribed values remain in either note.

Item 4. The count test is replaced by per-place set assertions: each Fit line equals that stage's refs (one box per part span), each net row has exactly one box ending in the tick cell, each open-pin row likewise, each `<ol>` item starts with one box and the item count equals the BENCH step count; the total is kept as a last assertion. Mutation: ticks.ts changed so the first net row gets no box and the second gets two (total preserved). The old count assertion would pass; the new test failed at `expect(boxesIn(rows[0])).toBe(1)` for both circuits. ticks.ts restored from a saved copy.

Item 5. NOT DONE AS SPECIFIED, premise refuted. assertPdf's own messages ("left no file at", "does not begin with %PDF", and the page-count refusal) cannot be reached through buildPacket: tools/guide's check (exited 0 but wrote no PDF), exportSheetPdf's own existence and %PDF checks, and defaultPdfPageCount (refuses a zero-page PDF, tried with a hand-built 0-page PDF) all fire first. So assertPdf's three throws are dead code behind earlier guards; I did not delete them (out of scope, say if wanted). The two bare toThrow() calls are now pinned to `/wrote no PDF at .*cmos-chaos-lfo\.pdf/`, which is tools/guide's wording plus this run's part path; the comment in the test says so. If tools/guide's hole is repaired and the wording changes, these two tests will name where. The "even with an old part in place" test was renamed to what it checks (refuses, names the part, publishes nothing); the second assertion (no packet published) is kept. The seeded-path scenario is covered by the existing "a part already at the path a run prints to refuses" test.

Item 6. Removed the unreachable duplicate-detection branch and the `seen` map, and removed `sheetOf` with its unreachable undefined throw (printParts now uses `c.sch`, which assertSheets has already verified equals the supplied sheet). Deleted the misleading "supplying one circuit's sheet twice" test and its helper. Added tests for the missing-entry branch and the `extra` branch. Mutation: extra check disabled, the new extra test failed at `toThrow(/names not-a-circuit, which the packet does not carry/)`.

Item 7.
- concat-pdf.test.ts comment reworded to state the byte comparison against the committed render; "approved" removed.
- New test: the cover's last contents entry ends on the merged packet's last page. Mutation: page count of each part inflated by one in printFront; the test failed at `Expected: 15`.
- Stage notes: added production `assertNotesPrinted` in packet-html.ts (refuses naming the stage), plus a test that every declared note is in the HTML and a test that a note the renderer rewrites (markdown emphasis) is refused. Mutations: stage note dropped in stages.ts, which the new production check caught first (named "the note of the stage ... is not in the printed procedure"); production check also removed, which the "every declared stage note" test caught (`expect(html).toContain(note)`); production check removed alone, which the rewritten-note test caught.
- Regexes tightened: hookup.test.ts now `/no component of block lfo \(id starting lfo_\) has a pin on net \+5V/`; mutating the message ("net" to "rail") failed that assertion. verdict.test.ts now `/yields 3 path\+sha256 pairs; expected four/`; mutating "four" to "five" failed it (and the fifth-pair test). drive-procedure.test.ts now `toContain("Remove the measurement load from pin 6, the resistor to ground")`, his exact sentence. I did NOT mutation-test that one: it needs a temporary edit to his BENCH.md, which is off limits and which the permission classifier refused. Unverified by mutation.
- Duplicate controls: the doctored-byte test.each removed from verdict.test.ts; bound.test.ts kept (it has the positive control and the per-path regex). Mutation: assertBound made to compare only .kicad_sch files; bound.test.ts failed for both .kicad_pro cases and the last-file case, and verdict.test.ts's remaining kicad_pro test failed.
- parts-tables.ts: header comment added saying why it lives in tools/ with only a test consumer.

Not done or caveats: Item 5 as above; drive-procedure regex lacks a mutation run; the three dead assertPdf throws in packet.ts remain.
