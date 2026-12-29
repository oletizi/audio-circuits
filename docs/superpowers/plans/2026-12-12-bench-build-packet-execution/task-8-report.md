Task 8 report: assemble the packet, the CLI and the make target

Commits: 9e3b8038 (assembly, CLI, make target, tests), 381c512c (two tests bound to what they claim). Pushed.

WHAT I BUILT

- tools/bench-packet/style.ts: the packet's stylesheet = imported STYLE + packet rules, including td.writable. tools/guide/ untouched.
- tools/bench-packet/ticks.ts: tick boxes added to the HTML the renderers emit (each function throws when it finds nothing to edit).
- tools/bench-packet/packet-circuits.ts: the two circuits declared once (name, title, BENCH path, sheet, stages, front headings, intent, designators, cautions).
- tools/bench-packet/packet-html.ts: frontHtml(facts), circuitHtml(circuit).
- tools/bench-packet/packet.ts: PacketTools, printParts, assemble, buildPacket, kicadVersion.
- tools/bench-packet/packet-cli.ts, make/bench-packet.mk, Makefile include line.
- tests/bench-packet/packet.test.ts, tests/bench-packet/ticks.test.ts.
- Modified tools/bench-packet/concat-pdf.ts (see Deviations 2).

DEVIATIONS FROM THE BRIEF, stated plainly

1. frontHtml takes a RunFacts argument (kicadVersion, contents) instead of no arguments. The cover must name the version of the binary that exported the pages and carry page numbers, and a no-argument function would have to default or invent both. All the brief's cover assertions are used verbatim, called as frontHtml(FACTS).
2. concat-pdf.ts needed a change. The first real run of the packet failed in concatPdfs on Chrome-printed pages (verbatim): "could not read the fonts of .../front-1.pdf from /opt/homebrew/bin/qpdf: page 1 font /F10 has no /CharProcs." Task 6's pageFontHashes only understood kicad's Type3 fonts. I added embeddedProgramHash: for a Type0 font it hashes the embedded FontFile2/3 program (Type0 -> DescendantFonts -> FontDescriptor); anything else still refuses. Type3 hashing is unchanged (concat-pdf tests pass). Test: "a browser-printed page's embedded font programs are hashed" (mutation M10 below).
3. Test order / RED. I wrote the implementation scaffold and the tests in one sitting and the first run was against both, so there is no clean "frontHtml is not defined" RED for the brief's tests. The first failing run was the font error above (a real defect the tests found). Instead each control was proven by mutation (below), which is the stronger evidence for these tests.

HOW TOOLS ARE RESOLVED

make/bench-packet.mk uses the same ifeq ($(origin X),undefined) shape as make/board.mk, through tools/cli/resolved-default.ts, for KICAD_CLI, HTML_TO_PDF and PDF_MERGE (PDF_MERGE is the qpdf binary), all exported. packet-cli.ts requires all three from the environment and throws naming the variable if one is missing; nothing is defaulted in TypeScript. Tests resolve KICAD_CLI/HTML_TO_PDF/PDF_MERGE from env or the repo's own install defaults and fail in beforeAll if a binary is absent. qpdf exit 3 is refused (inherited from concat-pdf.ts runBuffer, untouched).

R7: THE WRITABLE RULE

- Added in style.ts: td.writable { height: 0.36in; min-width: 0.55in; } appended to the imported STYLE.
- Test "the emitted stylesheet gives a writable cell a real print height" parses the rule out of the emitted document's own style element and requires >= 0.3in, for the cover and both circuits. The brief's test ("every blank recording cell carries the writable class") is kept and strengthened: the count of class="writable" equals the count of blank cells counted from the markdown source, and no bare <td></td> remains.
- Mutation M1 (delete the rule): only the stylesheet test failed; the class test still passed. That is the pair's point.
- Measured on paper: rows of the film table are 0.355 to 0.365 in tall (200 dpi render, line positions).

TICKS VERSUS WRITE-INS (decided deliberately)

- Ticks (existing CHECKBOX / td.tick / .box mechanism, one inline span form for list items and paragraphs, with a guard that the two share markup): each part fitted (Fit line), each net row, each open pin ("Pins left open" table), each hookup wire that is to be made now (Done column), each numbered procedure step.
- Write-ins (class writable, 0.36in): every blank cell in the BENCH.md recording tables.
- A blank cell is either one or the other. The hookup Done cells were blank markdown cells and are converted to ticks, so they no longer carry writable. The deferred VCO row keeps its text ("waits for the drive procedure"); its tick is step 3 of the drive procedure.
- The stage list's tick boxes did not exist (stages.ts emits no box); they are added after rendering in ticks.ts, and coverage (assertStageCoverage) still runs on the unmodified stage text. Box counts are tested against independent counts (refs + nets + noConnect + ordered steps counted from the source).

PROCEDURE STEPS: recording space (a judgement the brief left open)

Decision: a tick box before each numbered step, and no free-writing space inside the step. Reasoning: every reading a step asks for already has a table in the BENCH.md (LFO steps 1 and 3 map to the "Item / Reading" table; drive steps 1, 2, 4 and 5 map to the Item, Load-to-ground, D2 and Power-on tables), so a second recording space in the step would be a second place for one reading. What a step does not have is a place to show it was done, and order matters most at drive step 3, where the J1 pin 3 attachment must follow removal of the pin 6 load; the tick is the "its own tick box there" that the design asks for. Bullet lists are conditions and are not ticked.

RAIL NAME

The hookup table prints +5V (the rig's name, and the core board's) and both circuits' own pages, parts lists and notes say VCC. I changed no hookup text (hookup tests pin it). The cover has a "Names" paragraph stating that +5V in the hookup and VCC on each circuit's page are one net. The two names are derived, not typed: VCC from the two drawing intents' power-kind nets (refuses if they differ), +5V from the hookup row that has a block endpoint on a non-ground net.

HOW I KNOW THE PRINTED PDF IS FROM THIS RUN (not defaultPrintGuidePdf's check)

- assemble creates a fresh directory per run (mkdtemp under outDir) and prints every part into it; the output path is asserted absent before the converter runs (and the sheet export path likewise).
- After defaultPrintGuidePdf I independently check exists, %PDF, and page count >= 1 via qpdf (assertPdf).
- The older bench-packet.pdf is removed at the start; the finished PDF is renamed into build/packet/ only after concatenation and the slot check; the run directory is removed in a finally.
- Slot binding: each circuit's page(s) in the merged PDF must have the content-stream hash of the committed .pdf beside that circuit's declared sheet. The sheets map must equal each circuit's declaration (swapped or duplicated refuses by name). No whole-file hash is used.
- Not covered: nothing compares the Chrome-printed text with the HTML it came from beyond page count >= 1; a Chrome that printed a different non-empty document into the fresh path would not be noticed.

TESTS (all verbatim summaries)

- bun run typecheck: clean.
- bun test tests/bench-packet/ tests/circuits/bench-parts-tables.test.ts: 151 pass, 0 fail (9 files). Also tests/guide and tests/not-source.test.ts: 218 pass.
- First failing run (verbatim excerpt): "error: could not read the fonts of /var/folders/.../front-1.pdf from /opt/homebrew/bin/qpdf: page 1 font /F10 has no /CharProcs." then "0 pass 1 fail". After the concat-pdf change: "27 pass 0 fail" for packet.test.ts.

MUTATIONS (each reverted from a saved copy; git status clean after)

- M1 delete td.writable rule: "the emitted stylesheet gives a writable cell a real print height" fails; message "no .writable rule with a height in inches in the emitted stylesheet" (thrown by the test's own parser; the writable-class test still passes).
- M2 height 0.05in: same test, toBeGreaterThanOrEqual: "Expected: >= 0.3 Received: 0.05".
- M3a front slice after the stages, guard on: circuitHtml itself throws "the caution "Designator collision." prints after the first build stage" (test file errors at the call).
- M3b same with the guard off: the test's own assertions fail for both circuits: "Expected: < 3568 Received: 10950" and "Expected: < 3574 Received: 9933".
- M4a declared-sheet check off, swapped sheets: the build STILL refuses, by the slot check ("the cmos-chaos-lfo slot (pages 8 to 8 ...) does not carry the page committed beside ..."); my test fails only because it pins the first layer's message /declares its sheet as/. So here a different guard caught it than the one the test names; both layers exist deliberately.
- M4b declared-sheet check off AND slot check off: swapped test fails "Received function did not throw" and the packet is published with swapped pages. This is the slot check's own control.
- M5 duplicate and declared checks off: both refusals come from the slot check; same message-pinning caveat as M4a.
- M6 (first attempt) run in outDir, one absence check off: the stale test failed, but because the OTHER absence check (sheet) fired, not the one under test. M6b with both absence checks off, fixed path, no cleanup: the stale test fails on its own assertion: "Expected pattern: /wrote no PDF/ Received function did not throw Received value: .../bench-packet.pdf", i.e. the old parts were published. This also exposed that my first stale test planted only front-0.pdf and the two-pass front print happened to throw on front-1; the test now plants every path an unfresh run would use (commit 381c512c).
- M7 old packet not removed first: "nothing is published ... an older packet is not left looking current" fails: "Expected: false Received: true".
- M8 hookup Done cells left blank: "the hookup has one tick box ..." fails: "Expected: 3 Received: 0".
- M9 procedure steps not ticked: both per-circuit box-count tests fail: "Expected: 44 Received: 41" and "Expected: 38 Received: 33".
- M10 embedded font hash constant: "a browser-printed page's embedded font programs ..." fails on the not.toEqual assertion.
- M11 cover says "ready": "the cover derives no status of its own" fails: Expected to not contain "ready".
- M12 cover drops the version: the version tests fail ("Expected to contain: "kicad-cli 9.9.9-sample"").
- M13 cover drops the two-sources sentence: the brief's /two sources/i test PASSED (the heading also says "Two sources"); I added a second assertion on the sentence; it now fails: "Expected substring or pattern: /two sources, and nothing in this packet compares one with the other/".
- M14 version constant instead of read from the binary: "the version on the printed cover is the one the exporting binary reports" fails ("Expected to contain: "kicad-cli 99.1.2-fake"") using a fake kicad-cli that reports another version and delegates the export.
- M15 absence check only off, fresh dir kept: "a part already at the path a run prints to refuses" fails; the build is still safe because the directory is fresh.
- Not mutation-tested: assertBound is called in frontHtml and assemble but no test in this file changes a bound file (verdict.test.ts covers assertBound itself; I may not edit the bound files).

WHAT THE PAPER SHOWS (measurements and observations only; no verdict)

Built with make bench-packet: 15 pages. Page count equals the sum of the parts' counts (test). Pages 1-2 cover and hookup (US Letter portrait), 3-7 LFO procedure, 8 LFO schematic page (11 x 8.5 in landscape, unscaled), 9-14 drive procedure, 15 drive schematic page (landscape). Contents on page 2 lists those ranges.

- Ink extents on the 13 portrait pages (100 dpi renders): x from 0.49 to 7.99 in on an 8.5 in page; nothing outside the 0.5 in margins. Landscape pages: ink 0.39 to 10.60 in of 11 in.
- Blank recording cells: 0.355 to 0.365 in tall. Tick boxes are 11 pt squares; the hookup Done column and the stage Done columns carry them.
- Page 1 is full to y = 10.04 in; the Contents table begins page 2, above the hookup.
- Tables that continue across a page break (header row repeats): LFO build-stage nets across pages 4 to 5; the LFO "Recording cv_out" table across 6 to 7 (rows 1-2, then 3-6); drive "Record what was fitted" across 9 to 10 (R9..R13, then C11, D2); the drive's first "Item / Reading" table continues from page 12 to page 13 (page 13 begins with the repeated header and the row "Chip supply current, unloaded"). That last line comes from text extraction of pages 12 and 13 after the final layout change; I read those two pages as images only before it.
- The two BENCH.md titles ("CMOS chaos LFO - bench procedure", "VCO current drive - bench procedure") print as h1 after the build stages (renderExcept returns the preamble after the front slice, as the brief orders), with the packet's own h1 at the top of each circuit. I added a top margin to a second h1.
- The cover's hookup heading was printing twice (my h2 and hookup.ts's bold "Hookup"); my h2 is now "Wires between the three boards".
- Stage 4 of the drive: before a keep-with-next rule its "Fit:" line sat at the foot of one page with the note and table on the next; I added the rule (class stage and fit, break-after avoid). Where the final render has a stage heading near a page foot I did not recheck every stage.
- Page 7 (LFO) holds a table fragment only (ink to 2.2 in); page 14 (drive) ink to 4.84 in.
- I did not open the PDF in a viewer; I rendered each page to PNG with pdftoppm and read each of them. Colour of the schematic pages is as exported (not black and white).

SELF-REVIEW

- Touched protected paths? No: drafted/, tools/guide/, verdicts.md, known-gaps.md, either BENCH.md, boards/pt2399-core/, the .kicad_pcb were not edited (git status showed only my files).
- Used print-pdf.ts's assertPrinted existence check as the freshness mechanism? No; it is consumed unmodified and not relied on.
- Cover carries his two quotations with dates and no status word of its own; "approv" appears only inside his quote (tested).
- parsePartsTable not used in production code.
- Imports are relative with .ts extensions; no fallbacks; file sizes: packet.ts 219, packet-html.ts 179, test 294 lines.

CONCERNS

1. concat-pdf.ts was modified (Deviation 2): reviewer should look at embeddedProgramHash and decide whether hashing only the font program (not /W widths or ToUnicode) is enough for "the merge preserved the glyphs".
2. The slot check compares the exported page to the committed .pdf beside the sheet; a kicad-cli that draws differently from the one that made the committed render stops the build by design (it is 10.0.5 now and matches).
3. frontHtml signature differs from the brief (Deviation 1).
4. tools/guide/print-pdf.ts assertPrinted hole is untouched, as ordered; it still reaches make guide.
5. The cover's text (the "Names" paragraph, the "Exported with" and "Two sources" sections, and the wording about what the hash check means) is my own prose; the owner may want to read it.
6. Nothing compares the cover or procedures' printed text against the HTML they came from.

FIX ROUND 1

Item 1, assertBound control (commit after 381c512c; tests/bench-packet/bound.test.ts, 6 tests). The reader is injected, so a read function returns the real bytes plus one appended byte for one bound path; nothing under drafted/ is written or copied.
- Positive control: assertBound over the four real bound files with the real reader does not throw.
- Negative: for each of the four paths, the doctored reader makes assertBound throw with a message matching that path, "no longer matches the identity recorded in", and that file's recorded sha256.
- Mutation M16 (assertBound never throws): the negatives fail ("Received function did not throw"); the positive passes.
- Mutation M17 (assertBound always throws): the positive control fails, and the negatives for the 2nd to 4th paths fail because the message names the first path ("Received message: drafted/cmos-chaos-lfo/.../cmos-chaos-lfo.kicad_sch no longer matches..."), so naming the path is what separates a discriminating refusal from one that fires on everything.
- The files were restored after each mutation (git status clean).

Item 2, pages 12 and 13 re-read after the final layout (rebuilt, 15 pages; read as images at 100 dpi, measured at 200 dpi).
- Page 12: ink x 0.49 to 8.00 in, y 0.55 to 10.15 in. It opens with the last two lines of a paragraph that began on page 11. Steps 1 to 5 each carry a box. The first "Item / Reading" table starts at the foot with three rows (Rail volts at U2 pin 8, Ambient temperature, V6 unloaded).
- Page 13: ink x 0.49 to 8.00 in, y 0.50 to 10.14 in. It opens with the repeated header of that table, then its remaining three rows (Chip supply current unloaded, Clock measured at, Clock instrument). So that table breaks across the 12 to 13 boundary, between rows.
- Page 13 then holds, directly one under another with no vertical gap between them: the "Load to ground" table (header and 11 rows, 47K to 1K2), the "D2 forward drop / Current used" Item table (2 rows), and the "Power-on" table (header and 4 rows), followed by the heading "What this drive cannot tell you about pin 6" and its paragraph.
- Blank cell row heights measured on both pages: 0.355 to 0.365 in. In the Load-to-ground table a heavier rule is drawn between the 33K and 22K rows than between the others.
- Nothing falls outside the 0.5 in margins on either page.

Reason /W and ToUnicode are not hashed by embeddedProgramHash: glyph placement is in the content stream, which is hashed per page, so a width-array difference that changed the printed page would show up in that hash first.

FIX ROUND 2 (commit bb0abf27)

1. Font refusal arms now have fixture tests (tests/bench-packet/concat-pdf.test.ts), built from doctored copies in the scratch directory: Type3 with /CharProcs renamed (refuses: "is not a Type0 font ... (its /Subtype is "/Type3")"), a Chrome-printed page with /FontFile2 renamed (refuses on the count, "has 0 embedded programs"), and one with the /FontFile2 value replaced by a name (refuses with the reference message). A positive test shows a browser-printed page gives 64-hex hashes. Mutations: M18 subtype arm off fails the Type3 test (message then reads the count wording); M19 bad-reference arm folded into the count arm fails the bad-ref test on its first assertion; M20 zero-program arm off fails the count test (message reads "exactly one embedded program, undefined").
2. The guard is split. Count arm: "has N embedded programs (/FontFile2, /FontFile3, /FontFile); exactly one is expected". Reference arm: names the key and the value found, says it is not an indirect reference "<n> 0 R", so the stream cannot be read by object number to hash it, and is not skipped because an unhashed font is an unchecked glyph set. The bad-ref test also asserts the message does not contain "exactly one is expected".
3. labelOf became exported contentsLabel and throws naming the part and packet-circuits.ts. Test: a declared circuit gives its title; "not-a-circuit" throws. M21 (fall back to the internal name) fails with "Received function did not throw  Received value: not-a-circuit".
4. make/bench-packet.mk: tools are recursive (=) and NOT exported; the recipe passes them as environment to the CLI. A first attempt that only changed := to = while keeping export would still have expanded all three for every recipe; the new test tests/bench-packet/make-target.test.ts uses a bun shim that logs calls: make help and make -n typecheck make 0 resolver calls; make -n bench-packet makes exactly kicad-cli, html-to-pdf, pdf-merge. M23 (:= on KICAD_CLI) and M24 (export of a recursive variable) each fail the zero-calls assertion. make bench-packet still builds (15 pages); a root make help ends with the VEROROUTE and QMAKE override lines.
5. The stale-part test no longer matches print-pdf.ts wording; it asserts toThrow() plus that no packet is published. M25 (fixed path, absence checks off, no cleanup) fails it with "Received function did not throw" and the old packet path; the neighbouring absence test also fails.
6. Rule measurement, 600 dpi, page 13 (columns of the Load-to-ground table), before the margin: intra-table rules measure 0.72 to 0.84 pt at every row boundary, including the 33K/22K boundary (y = 2.875 in, 0.72 pt). The only heavy rules are 1.44 pt at y = 1.865, 6.115 and 7.125 in, the three table junctions. So the heavier line I reported between 33K and 22K at 100 dpi is not in the 600 dpi measurement: rules of 0.72 to 0.84 pt rasterise as one or two pixels at 100 dpi depending on position, and in the re-render after the margin a one-pixel-heavier-looking line shows at the 22K/15K boundary (y = 3.375 in, measured 0.72 pt). Row boundaries in the table after the change: 2.292, 2.645, 3.010, 3.375, 3.728, 4.093, 4.448, 4.812, 5.167, 5.532, 5.885, 6.250 in, thickness 0.72 to 0.84 pt.
   After adding table { margin: 0 0 10pt; } (test: "the emitted stylesheet separates abutting tables"; M22 removing it fails that test): no table rule measures above 0.84 pt on page 13; the three junctions are now separated (the Item table ends 1.865 in region, the Load-to-ground table starts 2.010 in region, the D2 table starts after 6.250 in, Power-on after 7.395 in). Page count stays 15.
