Task 7a report: h7-pedal drawing directory, the pedal's tables, the interface and entry pages

RENDERS FIRST
- interface: /Users/orion/work/audio-circuits-work/digital-pedal-platform/drafted/h7-platform/h7-pedal/interface.svg
  (150 dpi PNG: /private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/t7a-pedal/final/interface.png)
- entry: /Users/orion/work/audio-circuits-work/digital-pedal-platform/drafted/h7-platform/h7-pedal/entry.svg
  (150 dpi PNG: /private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/t7a-pedal/final/entry.png)

Both pages are UNREVIEWED. Nothing was sent to the owner.

STATUS: DONE_WITH_CONCERNS (concerns at the end; none withholds a page)

COMMITS (pushed to origin feature/digital-pedal-platform; no AI attribution)
- 25a2f97 h7 pedal: drafted directory, the pedal's tables, and the interface page (Task 7a)
- 22a0d1d h7 pedal: the entry page (Task 7a)

STEP 1: make draught-doctor, make draw
- make draught-doctor: "every tool pinned in draughting/tools.lock.json matches". akcli doctor's advisory lists `MISSING config: no akcli.toml` (optional).
- make -C boards/h7-pedal draw: exit 0, six drafts. No ADVISORY section. NO INDEPENDENT NETLIST block printed once (the board declares no netlist; a check not made).
- Paper (re-papered to US Letter by make draw): entry from A4, overshoot east 3.133 mm; pf from A5, fits; modsw from A5, fits; prail from A3, overshoot east 81.873 mm; ldo_vmid from A4, overshoot east 10.753 mm; interface from A5, fits.
- copperhead notes: entry "fits A4 at 21% ... no smaller sheet holds the reflowed content (A5 196x75 mm vs 190x94 usable)"; prail "fits A3 at 12% ... ()"; ldo_vmid "fits A4 at 27% ... (A5 225x87 mm vs 190x94 usable)"; modsw "hang refused: R8 could not be placed cleanly on Q1.1 ... drawn in a column instead"; pf and modsw "group ... was wider than the sheet; its columns wrapped onto 2 bands".
- Draft sha256s (recorded in RECORD.md and replay.sh): entry 561fc836..., pf b7e7c33e..., modsw b7d03319..., prail ef60fc61..., ldo_vmid 4ab75dd0..., interface 11fc06bf.... The replay's make draw (a second run) produced the same six, byte for byte.
- Draft measurements for all six are in RECORD.md ("The drafts every repair starts from").

TABLES WRITTEN (drafted/h7-platform/h7-pedal/repair/tools/)
- pwr-flag-homes.ts: RULING CR-MODULE-PWR-FLAGS, ROOT_SHEET "root", SHARED_FLAG_HOME {} and PRIVATE_FLAGS {}.
- cross-page-drivers.ts: RULING CR-MODULE-CROSS-PAGE-DRIVERS, CROSS_PAGE_DRIVERS [].
- erc-allowances.ts: ERC_ALLOWANCES [].
- title_block.py: DATE "2026-11-13", REV "A", COMMENT1 "generated - do not edit".
Why each table is empty, and the evidence: every pin on both pages is passive (Conn_01x20, Barrel_Jack, FerriteBead, C, C_Polarized, R, PMEG4030ER, TestPoint; read from the exports' and ERC's pin descriptions). kicad-cli ERC on both drafts and both pages reports no power_pin_not_driven and no pin_not_driven. Under the one-block root each page's own sheet has 0 errors with no stub flags, stand-ins or allowances. Each table's header states this. tables.ts reads all three ("0 shared flag home(s), 0 cross-page driver(s), 0 ERC allowance(s)"). No ruling was added to decisions.md.

PAGE: interface
- sha256 963777f3bf9df9c3b5d966ce48c71bf76071f902c716f88a65b07c621b88822a
- verify.sh (on the committed sheet): exit 0. Model comparison: componentIdentity 0, netMembership 0, pinIdentity 0, values 0, footprints 0 (footprintsUndeclared 2: the model declares none). Ports on the wrong net: 0 of 35. 35 of 39 exported nets carry a model net name (the 4 others are J1's NC pads 16-19).
- ERC, the sheet alone: 35 errors (pin_not_connected 35: hierarchical labels with no parent), 34 warnings (isolated_pin_label). Under the one-block root: /interface/ 0 errors, 0 warnings; / 1 error (label_dangling, a stub's label, which erc_sheets.py admits), 68 warnings (isolated_pin_label).
- Before -> after: crossings 0 -> 0; T-meetings 0 -> 0; orphan junctions 0 of 0 -> 0 of 1; tees without a dot 0 -> 0; collinear pairs 0 -> 0; labels 1 (0 global) -> 35, all hierarchical; paper fits -> fits; multi-stroke groups 0 of 1 -> 0 of 35; symbols 2 -> 2; pins 40 -> 40; wires 3 / 17.78 mm -> 40 / 351.79 mm; corners 0 -> 3; junctions 0 -> 1; depth 0 -> 0.
- How it was made: the module's interface layout.py and 02-wire.py (approved page) copied. The pedal's ports.json equals the module's, compared as name-to-pins maps. Changes: the title ("h7-pedal: interface"); the group rectangle's east edge, 195.58 -> 203.2 mm, because the first render showed J2's Value (801-43-020-10-012000, longer than the module header's) crossing it. A 300 dpi crop after the change shows the Value inside the rectangle.
- RECORD.md section: status UNREVIEWED; rulings CR-MODULE-PAGE-RAILS, CR-MODULE-PWR-FLAGS (no flag), CR-MODULE-PORT-LABEL-CHECK, the module-placement reuse and rectangle change, and UNDRAWN_STROKES (drawing choices); the before/after table; observations.

PAGE: entry
- sha256 5352fd5b917c96520681efa8421b8b63d9a0f92345156c776044f48708af0736
- verify.sh (on the committed sheet): exit 0. Model comparison 0, 0, 0, 0; footprints 0 (footprintsUndeclared 15). Ports on the wrong net: 0 of 4. 4 of 5 exported nets carry a model net name (/GND, /VIN, /VIN_A, /VIN_MSW; the fifth is VIN_FB, private, drawn as wire with no label).
- ERC, the sheet alone: 4 errors (pin_not_connected 4: hierarchical labels with no parent), 3 warnings (isolated_pin_label 1, lib_symbol_mismatch 2). Under the one-block root: /entry/ 0 errors, 0 warnings; / 3 errors (label_dangling 3, stubs' labels), 4 warnings (isolated_pin_label 2, lib_symbol_mismatch 2).
- lib_symbol_mismatch: "Symbol 'PMEG4030ER' doesn't match copy in library 'Diode'", on D1 and D2. The draft has the same 2 warnings (copperhead's embedded copy). Recorded, not acted on, and not diagnosed.
- Before -> after: crossings 2 -> 0; T-meetings 10 -> 0; orphan junctions 0 of 4 -> 0 of 21; tees without a dot 7 (10 collinear pairs) -> 0 (0); labels 9 on 4 nets (8 global) -> 4, all hierarchical; paper overshoots east 3.133 mm -> fits; multi-stroke groups 0 of 9 -> 0 of 5; symbols 15 -> 15; pins 27 -> 27; wires 47 / 731.52 mm -> 47 / 370.84 mm; corners 8 -> 3; junctions 4 -> 21; depth 0 -> 0.
- How it was made: its own layout.py and 02-wire.py through page.py's Wiring.
  - J3 is mirrored top to bottom (mirror x), so VIN (pin 2) is its upper pin. VIN runs on a row with a stub up to VIN's label, TP1, C1 and R1 hanging to GND, then FB1.
  - At VIN_FB a riser goes to D2's row, which ends in VIN_MSW's label. D1 continues into VIN_A: C3-C6, C7 and C2 hang, then TP2, then VIN_A's label at the east.
  - The GND row is under the VIN row, its label at the west, with TP3 hung under it. Both diodes are turned 180 (anode west).
  - The placement is the third. The first render showed FB1/D1 Values touching, TP1's Value on C1's, and capacitor Values reaching the next body. The second showed TP2's Value on VIN_A's label. layout.py records both.
  - The VIN label stands vertical, on a riser. This is an observation, recorded in RECORD.md.
- RECORD.md section: status UNREVIEWED.
  - Rulings: CR-PEDAL-DC-JACK, CR-PEDAL-FB-IN, CR-MODULE-BEAD-VALUE (FB1 reads "600R@100MHz" by valueFor, not the 3 uH model value), CR-PEDAL-TEST-PADS, CR-PEDAL-NETS (VIN_MSW), CR-MODULE-PAGE-RAILS, CR-MODULE-PWR-FLAGS (no flag), CR-MODULE-PORT-LABEL-CHECK.
  - Drawing choices: J3 mirror, the diode rotation, and VIN_MSW's stroke. VIN_MSW takes copperhead's VIN-family blue by copperhead's own family rule (engine.ts netColorsOf).
  - Also in the section: the before/after table, the lib_symbol_mismatch note, and observations.

REPAIR RECORD AND REPLAY
- drafted/h7-platform/h7-pedal/repair/: interface/ and entry/ (intent.json, layout.py, 02-wire.py, and the generated ports.json, net_strokes.json, 01-place.json, pins.json, 02-wire.json, 02-wire.nets.json, 04-hierarchical-labels.json); replay.sh; REPLAY.md; tools/.
- replay.sh is copied from the module's, with repair_block unchanged.
  - It runs make draw and requires the NO INDEPENDENT NETLIST block (the board has no netlist yet).
  - It checks all six draft sha256s, and each repaired block's intent against its committed copy.
  - It repairs interface and entry, and checks the sym-lib-table.
  - Next parts: 7b/7c add PAGE_* lines, names in REPAIRED, and repair_block calls.
- Replayed into a new empty directory before each commit: exit 0 both times, "replay.sh: every sha256 reached". The second replay reached the drafts, interface 963777f3... and entry 5352fd5b..., each byte-identical to the committed sheet.
- sym-lib-table: byte-identical to the module's (same project library, same relative path).
- Committed SVGs: draughting/pages/render.sh of the committed sheet in drafted/, copied beside it.

CHECKS RUN (after the last commit)
- verify.sh on both committed pages: exit 0, exit 0.
- bun run typecheck: clean (tsc --noEmit, no output).
- PEDALS_REPO=... port-execution verify.sh: 17 PASS.
- Carrier page sha256 c9355a88d72d589edccc457b3648e0141baf9f5cceb231adb94c3af69061d8f8: unchanged. The file is h7-carrier.generated-do-not-edit.kicad_sch.
- Every module sheet's sha256 is still the one in its RECORD.md (13 of 13).
- draughting/pages/verify-root.sh drafted/h7-platform/h7-module: exit 0.
- bun test: 3266 pass, 1 fail - the pre-existing tests/stripboard/temp-scratch.test.ts failure, flagging only "schgen-trial/comparator-controls.test.ts: 1 unnamed site(s)".

CONCERNS
1. The pedal's pages are not yet registered in any repository test.
   - tests/circuits/drafted-render-binding.test.ts lists only h7-module. Its control renders "power.svg", which the pedal does not have.
   - drafted-kicad-round-trip / registerDraftedProjectTests need a root sheet.
   - So nothing in `bun test` checks these two pages yet; verify.sh and replay.sh are the checks. Registering the pedal needs a control page other than power, and, for the project test, the root. I left both to the controller.
2. The three tables are empty. That is measured for interface and entry, but it does not hold for the board.
   - pf, modsw, prail and ldo_vmid carry power inputs (U1-U5) and will need flag homes, e.g. GND.
   - GND has no declared home yet. On the interface and entry pages the one-block root therefore puts no flag on GND's stub. That yields the label_dangling at / that erc_sheets.py admits.
3. PMEG4030ER lib_symbol_mismatch warnings (2, on both draft and page). This is copperhead's embedded copy against the installed Diode library. I have not diagnosed it.
4. The entry page's VIN hierarchical label stands at the top of a vertical stub with its text vertical (rotation 90). The interface page reproduces the module's 35 one-pad stubs. Both are reported as observations only; I make no judgement of either page.
5. CLAUDE.md drift check: I did not diff the injected CLAUDE.md against HEAD. Nothing in this task turned on the passages that have drifted before (the schgen paragraph).


FIX ROUND 1 (review: task-7a-review.md)

STATUS: DONE. Commit 0c7bfad, pushed. It changes only drafted/h7-platform/h7-pedal/RECORD.md. No sheet changed.

I1, the PMEG4030ER lib_symbol_mismatch. Each fact was measured by me, not relayed from the review:
- The installed Diode.kicad_sym (KiCad 10.0.5) line 43025 defines PMEG4030ER as `(extends "PMEG40T10ER")`. It carries Value PMEG4030ER, the PMEG4030ER.pdf datasheet and the description "40V, 3A ...".
- entry.kicad_sch line 970 embeds Diode:PMEG4030ER with no extends. The draft carries the same copy at line 969. It holds:
  - Value PMEG40T10ER;
  - the PMEG40T10ER.pdf datasheet;
  - the description "40V, 1A low Vf Trench MEGA Schottky barrier rectifier, SOD-123W";
  - the same footprint, filter and keywords.
- Pins and graphics are identical to the installed parent PMEG40T10ER. The pin tokens compare equal after whitespace normalisation, and all 12 polyline points compare equal.
- kicad-cli kicadxml export of the committed sheet:
  - The instance Value is PMEG4030ER,115, and the instance Datasheet and Description are empty.
  - The libpart Diode/PMEG4030ER carries the 1 A description, PMEG40T10ER.pdf and field Value PMEG40T10ER.
  - D1's and D2's libsource repeats the 1 A description.
- RECORD.md (entry section) now has a field table in the carrier record's shape. It states that this is not an electrical fault, notes the trap for a later output, and says what would settle it: the embedded symbol must carry the child's three fields. That needs either a lib_symbols text edit, which is a redraw the owner sees, or copperhead resolving extends with the child's fields. Neither was done, because the pages are with the owner.

I2, rulings. I took the ruling ids from each block module (grep of pedal/entry.ts and pedal/interface.ts) and checked each heading exists in decisions.md.
- entry added:
  - CR-PEDAL-BLOCKS;
  - CR-PEDAL-KINDS (D1 and D2 are `diode` with K=1, A=2; FB_IN is an inductor);
  - CR-PEDAL-CHASSIS-PAD (cited for what the page does not hold);
  - R-35 with R-40 (one PMEG4030ER per branch; the four cans);
  - R-36 (R_VBLD).
- The PWR-01 and PWR-02 that entry.ts cites are schematic-checklist items, not rulings. The section says so.
- interface added:
  - CR-PEDAL-BLOCKS;
  - CR-PEDAL-TEST-PADS (cited for what it does not hold);
  - R-5 (two 1 x 20 parts, female on the pedal);
  - R-61 (the Mill-Max socket, its Value);
  - RR-5 (pins 16-19 NC).

Minors:
- 1 (twin comments in layout.py/02-wire.py): not taken. It touches repair files, not RECORD.md, and the coordinator limited this round to RECORD.md. The interface layout.py docstring already names its module twin; 02-wire.py does not.
- 2 (CLAUDE.md drift): checked mechanically, in part. CLAUDE.md on disk was last changed 2026-11-01, before this session began. Five distinctive passages of the injected copy were each found once in the file on disk, including the schgen paragraph and the parts.ts:245 pointer. A phrase not from CLAUDE.md was found 0 times, as a control. I found no disagreement. This was a spot check of passages, not a full diff.
- 3 (test registration): not taken (not RECORD.md). It stays as concern 1 above.

Checks after the fix:
- verify.sh on interface: exit 0, sha256 963777f3bf9df9c3b5d966ce48c71bf76071f902c716f88a65b07c621b88822a, unchanged.
- verify.sh on entry: exit 0, sha256 5352fd5b917c96520681efa8421b8b63d9a0f92345156c776044f48708af0736, unchanged.
- git diff before the commit touched RECORD.md alone.
- A byte count of RECORD.md finds 0 NUL bytes.

Concern 3 above is now diagnosed (I1). Concern 5 is answered by Minor 2.
