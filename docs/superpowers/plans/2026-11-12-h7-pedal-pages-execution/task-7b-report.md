Task 7b report: the h7-pedal pf and modsw pages

RENDERS FIRST (150 dpi PNG, white background)
- pf: /private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/t7b/final/pf.png
- modsw: /private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/t7b/final/modsw.png
- Committed SVGs: drafted/h7-platform/h7-pedal/pf.svg, drafted/h7-platform/h7-pedal/modsw.svg

Both pages are UNREVIEWED. Nothing was sent to the owner.

STATUS: DONE_WITH_CONCERNS (concerns at the end; none withholds a page)

COMMITS (pushed to origin feature/digital-pedal-platform; no AI attribution)
- d742a3a h7 pedal: the pf page, and the tables' first entries (Task 7b)
- 0eff293 h7 pedal: the modsw page (Task 7b)
- f6e6304 decisions.md: drop the Extended-by line on CR-MODULE-CROSS-PAGE-DRIVERS (Task 7b)

TABLE ENTRIES ADDED (drafted/h7-platform/h7-pedal/repair/tools/)
- pwr-flag-homes.ts: SHARED_FLAG_HOME = { GND: ROOT_SHEET }.
  - Why: the pf page's U1 GND and U2 GND are power_in. The pf page's one-block-root ERC reported power_pin_not_driven on U1 pin 2.
  - Survey of h7Pedal(): no pin on GND is a power output. It has 44 passive pins, 4 power_in pins, and U5's OPA1688 V- (power_in on the project symbol).
  - Why the root: CR-MODULE-PWR-FLAGS puts every shared net's flag on the root. The module's GND flag is on its power page only because that page was already approved with it.
- cross-page-drivers.ts: three entries.
  - 5V_A, driven by ldo_vmid U4 pin 1 OUT (power_out).
  - PF_TRIP, driven by pf U2 pin 6 1Y.
  - PF_ON, driven by pf U2 pin 4 2Y.
  - Each entry carries its source line. The model check passes on all three.
- erc-allowances.ts: still empty. Its header now covers all four pages drawn.
- No PWR_FLAG on any page. No PRIVATE_FLAGS.

NEW DRAFTED RULING AND TOOL CHANGE (needs the controller's decision)
- The problem: 5V_A reaches the pf page (U1 VDD, U2 VCC, both power_in). Its driver is U4 on the ldo_vmid page, a power_out pin.
- Measured on the pf page under its one-block root, with GND's stub flag in place in every run:
  - no stand-in on 5V_A: /pf/ reports power_pin_not_driven on U1 pin 6;
  - CR-MODULE-CROSS-PAGE-DRIVERS' TestPoint stand-in (via the PAGES_CROSS_PAGE_DRIVERS_TABLE override): the same error stays;
  - a PWR_FLAG on 5V_A's stub: 0 errors, 0 warnings.
- Why not a flag home for 5V_A: it would put a PWR_FLAG on a net U4's power_out already drives. That is the same pair of pin types CR-MODULE-PWR-FLAGS measured as pin_to_pin. This is inferred from the types; it was not measured with U4, because the ldo_vmid page is not drawn yet.
- Why not an ERC allowance: none was taken.
- The tool change, in draughting/pages:
  - cross-page-drivers.ts gains `standInKind`. It reads the driving pin's type from its symbol. For power_out it chooses a PWR_FLAG; for anything else, the TestPoint as before.
  - one-block-root.ts places that stand-in. It refuses a net that has both a flag home and a power_out driver entry.
- The ruling: drafted as CR-PEDAL-CROSS-PAGE-POWER-DRIVERS in docs/h7-platform/decisions.md.
  - It is labelled as drafted by the Task 7b implementer, for the controller to adopt or strike.
  - An "Extended by" line I first added to CR-MODULE-CROSS-PAGE-DRIVERS was removed in f6e6304. It shifted every later line of decisions.md, and the pedal block tests cite that file by line number: five of them failed (entry, pf, modsw, prail, ldo_vmid). The new ruling, appended at the end of the file, names the ruling it extends.
- The module is unaffected:
  - none of its entries has a power_out driving pin;
  - drafted/h7-platform/h7-module/repair/tools/erc-control.sh: "every control came out as stated", exit 0;
  - draughting/pages/verify-root.sh drafted/h7-platform/h7-module: "every check passed", exit 0.

PAGE: pf
- sha256: 7096a9befaf2e62b42218a2153a34fa317fc9cad0a1ad5e1ae9c0d198a4b2385
- verify.sh on the committed sheet: exit 0.
  - Model comparison: 0, 0, 0, 0; footprints 0 (13 undeclared).
  - Ports on the wrong net: 0 of 5.
  - Under the one-block root, /pf/: 0 errors, 0 warnings. The root has a stub flag on GND and a PWR_FLAG stand-in on 5V_A.
  - Under the one-block root, /: 2 label_dangling (the PF_ON and PF_TRIP stubs, admitted by erc_sheets.py).
  - No allowance excused anything.
- Measures, draft -> page:
  - crossings 5 -> 3; T-meetings 1 -> 0;
  - orphan junctions 0 of 7 -> 0 of 21;
  - tees without a dot 1 -> 0; collinear overlapping pairs 1 -> 0;
  - labels 17 on 8 nets (11 global) -> 5, all hierarchical;
  - paper: fits -> fits; multi-stroke groups 0 of 17 -> 0 of 9;
  - symbols 13 -> 13; pins 34 -> 34;
  - wires 60 / 572.77 mm -> 57 / 795.02 mm; corners 13 -> 7; junctions 7 -> 21; depth 0.
- ERC, the sheet alone:
  - draft: 3 errors, 0 warnings;
  - page: 7 errors (pin_not_connected 5 from the hierarchical labels; power_pin_not_driven 2), 3 warnings (isolated_pin_label, lib_symbol_issues, lib_symbol_mismatch).
- The three crossings come from the symbols' pin order (recorded in RECORD.md):
  - U1's MR sits between SENSE and CT, so its riser to 5V_A crosses the SENSE row.
  - U2's PF_TRIP joins 1Y to 2A. Those two pins separate {2Y, GND} from {1A, VCC}, so the run under U2 crosses U2's GND drop and PF_ON's row.
- Warnings, diagnosed:
  - lib_symbol_issues (h7-platform library not in the configuration): a block page has no .kicad_pro. The module's sdram and reset_boot pages show the same warning.
  - lib_symbol_mismatch on U2:
    - The installed SN74LVC2G14DBV extends Inverter_Schmitt_Dual. The embedded copy is the parent flattened: its pins and graphics equal the parent's.
    - Its Value, Datasheet, Description, Footprint and filters are the parent's. RECORD.md has the field table.
    - The export describes U2 as "Dual schmitt inverter", with no data sheet or footprint. U2's instance Value is SN74LVC2G14DBVR.
    - This is not an electrical fault.
  - Control: the draft copied beside the committed sym-lib-table shows the same two lib warnings. So they come from the library context, not from the repair.
- RECORD.md section:
  - status UNREVIEWED;
  - rulings: CR-PEDAL-BLOCKS, CR-PEDAL-KINDS, R-36, R-37, R-40, CR-PEDAL-POWER-READINGS, CR-PEDAL-POWER-DATASHEET-ENDS, CR-PEDAL-SYMBOL-TPS3808G01, CR-PEDAL-SYMBOL-DIODES, CR-PEDAL-PIN-MATCH, CR-MODULE-PAGE-RAILS, CR-MODULE-PWR-FLAGS, CR-MODULE-CROSS-PAGE-DRIVERS plus the drafted CR-PEDAL-CROSS-PAGE-POWER-DRIVERS, CR-MODULE-PORT-LABEL-CHECK;
  - the power.md, bypass-relay.md and parts.md lines are named as design notes, not rulings;
  - drawing choices (C9 and C11 at the west by the labels, the rotations, VIN's default stroke);
  - the 5V_A stand-in measurement table, the before/after table, the U2 field table, the crossings, and observations.

PAGE: modsw
- sha256: 89ed82bcbc60b4e2f075257768f68a4a66370348dc5db4e7c4b9632ca3099dc2
- verify.sh: exit 0.
  - Model comparison: 0, 0, 0, 0; ports on the wrong net: 0 of 5.
  - Under the one-block root, /modsw/: 0 errors, 0 warnings. PF_ON and PF_TRIP take TestPoint stand-ins for pf U2.
  - Under the one-block root, /: 2 label_dangling (the VIN_MOD and VIN_MSW stubs).
  - Control: with the driver table overridden to [], /modsw/ reports pin_not_driven on Q2 G and Q3 G.
- Measures, draft -> page:
  - crossings 0 -> 1; T-meetings 0 -> 0;
  - orphan junctions 0 of 2 -> 0 of 13; tees without a dot 0 -> 0; collinear 0 -> 0;
  - labels 17 on 8 nets (15 global) -> 5, all hierarchical;
  - paper: fits -> fits; multi-stroke groups 0 of 17 -> 0 of 10;
  - symbols 13 -> 13; pins 28 -> 28;
  - wires 41 / 257.81 mm -> 40 / 464.82 mm; corners 15 -> 5; junctions 2 -> 13.
- ERC, the sheet alone:
  - draft: 4 errors, 0 warnings;
  - page: 7 errors (pin_not_connected 5, pin_not_driven 2), 4 warnings (isolated_pin_label 2, lib_symbol_mismatch 2).
- The one crossing: node X joins R10 (Q1's source side) to C12 (Q1's drain side) under Q1. That encloses the gate network, so R9's drop to Q2 crosses the X row.
- lib_symbol_mismatch on Q2 and Q3:
  - The installed AO3400A extends Q_NMOS_GSD. The embedded copy is the parent flattened: pins 1 G input, 2 S, 3 D equal the parent's.
  - Its Value, Datasheet, Description and Footprint are the parent's. RECORD.md has the field table.
  - This is not an electrical fault.
- RECORD.md section:
  - status UNREVIEWED;
  - rulings: CR-PEDAL-BLOCKS, CR-PEDAL-KINDS, R-38 (as amended by R-41, R-42, R-49), CR-PEDAL-POWER-READINGS, CR-PEDAL-NETS, CR-PEDAL-TEST-PADS, CR-PEDAL-SYMBOL-AOD4185, CR-PEDAL-SYMBOL-AO3400A, CR-PEDAL-SYMBOL-DIODES, CR-PEDAL-PIN-MATCH, CR-MODULE-PAGE-RAILS, CR-MODULE-PWR-FLAGS, CR-MODULE-CROSS-PAGE-DRIVERS, CR-MODULE-PORT-LABEL-CHECK;
  - drawing choices:
    - Q1 at rotation 270 with mirror x: source west, drain east, gate down;
    - the diode rotations;
    - PF_ON and PF_TRIP take copperhead palette colour 3, teal. They are a family of two by copperhead's rule; the draft's MSW and VIN colours are kept;
    - Q1's fields were moved up after the first render.

RECORD.md, OTHER CHANGES
- New section "The tables after Task 7b".
- The interface and entry bullets that said "pwr-flag-homes.ts is empty" now say it was empty when each page was drawn.
- Re-run with the new tables: verify.sh exits 0 on interface and entry, and /interface/ and /entry/ stay at 0 and 0.
  - The `/` label_dangling count changed (interface 1 -> 0, entry 3 -> 2), because GND's stub now carries the root's flag.
  - Their pages' bytes are unchanged.

REPLAY
- replay.sh: REPAIRED is now "interface entry pf modsw", with PAGE_PF, PAGE_MODSW and their repair_block calls. REPLAY.md gained the two rows.
- Replayed into a new empty directory before each commit; exit 0 both times, "replay.sh: every sha256 reached".
- The second replay reached all six drafts and these pages, each byte-identical to its committed sheet:
  - interface 963777f3...;
  - entry 5352fd5b...;
  - pf 7096a9be...;
  - modsw 89ed82bc....
- Per-block repair files: repair/pf/ and repair/modsw/, each with intent.json, layout.py, 02-wire.py and the generated JSON. __pycache__ is gitignored.

CHECKS (after the last commit)
- bun run typecheck: clean.
- PEDALS_REPO=... port-execution verify.sh: 17 PASS, 0 FAIL.
- Carrier page sha256 c9355a88d72d589edccc457b3648e0141baf9f5cceb231adb94c3af69061d8f8: unchanged.
- Module sheets: 13 of 13 match their RECORD.md sha256.
- verify-root.sh on the module: exit 0. Module erc-control.sh: exit 0.
- bun test (after f6e6304): 3266 pass, 1 fail. The failure is the pre-existing tests/stripboard/temp-scratch.test.ts, flagging schgen-trial/comparator-controls.test.ts. The run before f6e6304 also had the five line-citation failures described above; the fix cleared them.

CONCERNS
1. CR-PEDAL-CROSS-PAGE-POWER-DRIVERS is a ruling I drafted, plus a shared-tool change. The controller must adopt or strike it.
   - If it is struck, the pf page fails verify.sh on U1's VDD. That fault is in the check, not in the page.
   - The alternatives are an ERC allowance or a flag home for 5V_A. The 5V_A flag home would conflict with U4 at the assembled root (inferred from pin types, not measured).
2. VIN_MSW is drawn blue on the entry page and purple on modsw. copperhead colours each page's families on their own, and the repair keeps the draft's strokes. Recorded as an observation.
3. Embedded extends symbols (U2, Q2, Q3; and 7a's D1, D2) carry their parents' generic fields into the export. This is a trap for any later BOM or netlist consumer. It is recorded, not fixed; fixing it would change the page bytes.
4. The pedal pages are still not registered in tests/circuits/drafted-render-binding.test.ts (7a's concern 1, open). verify.sh and replay.sh are the checks.
5. CLAUDE.md drift: spot check only, not a full diff. Five distinctive passages of the injected copy were found once each on disk; a control phrase was found 0 times. CLAUDE.md was last changed 2026-11-01. The file on disk is 700 lines, longer than the injected copy appeared to be, and I did not compare beyond those passages.
6. Pre-existing failures, not mine to fix: tests/stripboard/temp-scratch.test.ts.
