Task 7 report: part sets.

Implemented tools/cad/part-set.ts (PartSet, loadPartSet), docs/soundsketch/enclosure/parts-digikey.json, tests/cad/part-set.test.ts.
Ruling R4 applied: stacked daisy-seed3 (generated) on J6, J7. Panel entries carry source generated|vendor|panel; holes 6, 7 (A-7904), 9, 10 (A-660 bezel), 14 (A-2237).
Loader refuses: unknown board ref, unknown model per registry, missing template line, rejected vendor model, hammond-1590n1 as a part, stacked on a ref not in the set.
SMD parts are not set entries (kept as KiCad library models); source "kicad" is accepted in the type.
Recorded as ordered, mismatches left for Task 9: line 9/10 drill 6.0 vs A-660 needs 7.7; line 14 drill 8.1 vs A-2237 needs 12.
Tests: part-set 6 pass; bun test tests/cad 124 pass; typecheck clean.
TDD note: the tests and implementation were written together, no separate RED run was captured.

Fix round 1.
The set is now total over the board. parts-digikey.json has `kicad` (55 refs, enumerated) and `none` (FS1, FS2, Pwr_9v1, Pwr_Gnd1, each with a reason). PartSet gains `none`; kicad refs appear in `board` with source "kicad".
Loader refuses: unaccounted refs (names them), a ref listed twice, a none/kicad ref not on the board, a none entry without a reason, a duplicate panel hole; read/parse errors name the file.
RED: `bun test tests/cad/part-set.test.ts` gave 5 pass 6 fail (new tests, expected: behaviour absent). GREEN: 11 pass.
Full: `bun test tests/cad` 129 pass 0 fail; `bun run typecheck` clean.
