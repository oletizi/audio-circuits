Task 7 report. Commit a4dfe5f0.

Edits to docs/vco-current-drive/BENCH.md:
1. Power-on section: added ", 1000 ohms" after `noteFiveFloorOhms()` and ", 9200 ohms" after `recommendedMinOhms()`.
2. First measurements: inserted new step 3 after step 2; old 3 and 4 are now 4 and 5. Steps read 1,2,3,4,5.

New step 3 as committed:
3. **Hand pin 6 to the drive.** Remove the measurement load from pin 6, the resistor to ground
   from step 2, so that nothing but the circuit is on the pin. Then attach the drive's `vco_drive`
   to J1 pin 3, on the core board's external header. From here the circuit's own Q1 is what pulls
   current out of pin 6, through D2.

Test: tests/bench-packet/drive-procedure.test.ts (brief's five tests, plus imports). Failed first (3 fail, 2 pass), then 5 pass.
bench-parts-tables.test.ts: 33 pass, 0 fail. typecheck: clean. ## Parts untouched (diff touches only the two hunks above). No CR characters in diff.
Files changed: docs/vco-current-drive/BENCH.md, tests/bench-packet/drive-procedure.test.ts.

Correction commit 9abec033: step 3 now also says "Set RANGE fully up before you attach, as in the power-on section: that puts R_sense at its largest, which holds back the current the sink can demand the moment the wire lands." No figures restated. Re-ran: drive-procedure 5 pass; bench-parts-tables 33 pass, 0 fail; typecheck clean.

Tick box: I originally INFERRED it. Now VERIFIED against tools/bench-packet/markdown.ts: renderList emits a plain ol with start attribute and li items; there is no checkbox in the renderer, and grep for checkbox/tick in tools/bench-packet/*.ts finds nothing. Numbered steps get no box from the renderer (a CSS or Task 8 layer could add one; I did not look beyond tools/bench-packet/*.ts for markdown/CSS output).

Fix round 1: the test now requires the text "`noteFiveFloorOhms()`, <value> ohms" and likewise for recommendedMinOhms, built from each function's return value; comment corrected. Control: changed 9200 to 9100 in BENCH.md; "the figure printed beside recommendedMinOhms() is what it returns" failed (4 pass, 1 fail). Restored from a saved copy (git status clean for BENCH.md). Final: drive-procedure 5 pass; bench-parts-tables 33 pass 0 fail; typecheck clean.
Shared exposure, not fixed: the figures 21.2K, 1188 ohms and 2.4920 V in BENCH.md have no test tying the printed number to its function. The lead-in at BENCH.md 89-90 left for the owner.

Concerns / judgement calls (original, tick-box item superseded by the above): the step prose is mine (brief gave no wording). It adds no power-state instruction and no expected reading, since neither is in the brief or file. The tick box is not in the markdown; I assume the renderer adds one per numbered step. Historical line-number citations in past plan records left alone.
