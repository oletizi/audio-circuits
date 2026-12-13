Task 7b review: the h7-pedal pf and modsw pages (0c7bfad..f6e6304)

Reviewer scope: electrical and procedural facts only. No statement here evaluates a drawing (EVALUATING-DRAWINGS.md).
Read in one pass from the review package diff; outside it, one focused check per named risk, listed with each.

### Spec Compliance

- PASS: Spec compliant for part 7b (brief step 2, the pf and modsw pages; step 3 is the controller's). Both pages are committed with op-lists under repair/pf/ and repair/modsw/, replay.sh extended (replay.sh REPAIRED and the two repair_block calls), verify.sh exits 0 on each, renders committed (pf.svg, modsw.svg), a RECORD.md section for each with status UNREVIEWED and its rulings, and three commits pushed.
- CANNOT VERIFY FROM DIFF: whether `bun test`, `bun run typecheck` and the port-execution verify.sh (17 PASS) are green at f6e6304. The report claims all three; I did not re-run them (reviewer instructions). The carrier sha256 was not re-checked by me.

### Checks run (one per named risk)

(1) verify.sh on both committed pages (logs in my scratch directory, rev7b/verify-pf.log and verify-modsw.log):
- pf: exit 0. sha256 7096a9be...2385. Model comparison componentIdentity 0, netMembership 0, pinIdentity 0, values 0, footprints 0 (13 undeclared). Port labels 0 of 5 on the wrong net. Under the one-block root, sheet /pf/: 0 errors, 0 warnings; sheet /: 2 label_dangling (PF_ON, PF_TRIP stubs). One-block root line: "stub PWR_FLAGs on GND; stand-in drivers on 5V_A (for ldo_vmid U4 OUT, a PWR_FLAG)". "no ERC error excused by a declared allowance".
- modsw: exit 0. sha256 89ed82bc...dc2. Model comparison 0, 0, 0, 0, footprints 0 (13 undeclared). Port labels 0 of 5 on the wrong net. Sheet /modsw/: 0 errors, 0 warnings; sheet /: 2 label_dangling. Stand-ins: PF_TRIP (pf U2 1Y), PF_ON (pf U2 2Y), both TestPoint. No allowance excused anything.
- Result: 0 model disagreements, 0 wrong-net ports, 0 ERC errors on the block sheet, both pages.

(2) The shared-tool change (draughting/pages/cross-page-drivers.ts:177-206, draughting/pages/one-block-root.ts:67-86):
- Can a PWR_FLAG stand-in excuse a net with no real power driver? Not through this change. A stand-in is made only for an entry in the board's cross-page-drivers.ts (standInsFor, cross-page-drivers.ts:180-183), and every entry is first held to the model by checkCrossPageDrivers (one-block-root.ts:68, before any stand-in is placed): the driving block exists, the designator is a component of that block, the pin exists on it and is on the entry's net in the model, the block has a port on the net, and the pin's name matches the symbol's library (cross-page-drivers.ts:136-166). standInKind (cross-page-drivers.ts:197-206) then reads that same pin's electrical type from the symbol library the drawing resolves (installed KiCad library, or the project library for h7-platform) and chooses a PWR_FLAG only when that real pin is power_out; it throws, naming the entry, when the symbol or pin cannot be resolved. So a PWR_FLAG stand-in exists only where a model-checked component pin of type power_out sits on the net on another page. The 5V_A entry names U4 pin 1 OUT on ldo_vmid; the pinName check passed in this run (verify.sh's tables step printed "3 cross-page driver(s)" with no refusal).
- What it does not cover, as a fact: the stand-in says the driver exists in the model, not that it is drawn; the ruling and the code both state that the assembled root must clear the net with the real driver (root-drivers.ts). The ldo_vmid page is not drawn yet, so 5V_A's real driver has not been through ERC on any page.
- Module unchanged: no file under drafted/h7-platform/h7-module or circuits/ is in the diff (git diff --stat 0c7bfad f6e6304 on those paths: empty). All 13 module sheets' sha256 appear in drafted/h7-platform/h7-module/RECORD.md (script rev7b/modsha.sh). `bash draughting/pages/verify-root.sh drafted/h7-platform/h7-module`: exit 0, "verify-root.sh: every check passed". I built the one-block root for each of the module's 12 blocks with the changed one-block-root.ts (rev7b/module-standins.sh): every module stand-in is a Connector:TestPoint (sdram 22, mcu 2, qspi 1, swd 1, decoupling 1), and each block's place_pwr_flag count equals its stub-flag count only (no PWR_FLAG stand-in anywhere in the module). drafted/h7-platform/h7-module/repair/tools/erc-control.sh: exit 0, "every control came out as stated".

(3) Replay into a new empty directory (rev7b/replay): `bash drafted/h7-platform/h7-pedal/repair/replay.sh <empty dir>` exit 0, "replay.sh: every sha256 reached". After 01 to 05: interface 963777f3bf9df9c3...822a, entry 5352fd5b917c9652...0736, pf 7096a9befaf2e62b...2385, modsw 89ed82bcbc60b4e2...c2; each "byte-identical to the committed sheet"; sym-lib-table matches. (Its `make draw` writes into the gitignored build/draw/, as every replay does.)

(4) RECORD.md (diff lines 88-541):
- Sheets table carries both sha256s, matching the replay and verify.sh. Status table: pf and modsw UNREVIEWED (Task 7b). Each section opens "Status: UNREVIEWED" with its sha256.
- Every ruling id cited in circuits/h7-platform/pedal/pf.ts (CR-PEDAL-BLOCKS, CR-PEDAL-POWER-DATASHEET-ENDS, CR-PEDAL-POWER-READINGS, R-36, R-37, R-40) and in modsw.ts (CR-PEDAL-BLOCKS, CR-PEDAL-NETS, CR-PEDAL-POWER-READINGS, CR-PEDAL-SYMBOL-AO3400A, CR-PEDAL-SYMBOL-AOD4185, CR-PEDAL-TEST-PADS, R-38, R-41, R-42, R-49) is listed in that page's "rulings this page rests on" (grep of the two .ts files against the sections).
- Field tables: U2 (embedded vs installed SN74LVC2G14DBV, extends Inverter_Schmitt_Dual) in the pf section; Q2/Q3 (embedded vs installed AO3400A, extends Q_NMOS_GSD) in the modsw section. Each names Value, Datasheet, Description, Footprint and filters, and states the export consequence and what would settle it.
- No quality claim found: the forbidden words do not appear about either page; the crossings and "what the page shows" subsections are labelled observations, not judgements.

(5) f6e6304 (`git show f6e6304`): one line deleted from docs/h7-platform/decisions.md, the "**Extended by:** [CR-PEDAL-CROSS-PAGE-POWER-DRIVERS] ... The TestPoint stays the stand-in for every other driving pin, so nothing above changes for the module." line under CR-MODULE-CROSS-PAGE-DRIVERS. Its stated reason (commit message): the insert shifted every later line, and the h7-pedal block tests (entry, pf, modsw, prail, ldo-vmid) cite decisions.md by line number. The new entry CR-PEDAL-CROSS-PAGE-POWER-DRIVERS (decisions.md, appended after the last ruling, before "What this document does not carry") carries "Label: Controller ruling (the owner may override). Drafted by the h7 pedal pages plan's Task 7b implementer ... for the controller to adopt or strike at review; it is not adopted until then", a "Costs if wrong" line (one tooling revision and one table entry; no page bytes change), and "Set by: drafted by the implementer". It names the ruling it extends in its first Decides clause. The PWR_FLAG pin type it cites was checked on disk: power.kicad_sym line 11070, PWR_FLAG's one pin is `power_out`.

(6) VIN_MSW strokes: TOOLING.md's verification set (TOOLING.md:804) has the row "per-net wire stroke consistency | a net drawn in two colours reads as two nets". It names no command and does not say whether the scope is one page or across pages. What verify.sh runs for it is "wire groups with more than one stroke" (pf 0 of 9, modsw 0 of 10), which is computed on one sheet only. No check in this repository compares a net's stroke across pages. Recorded in RECORD.md: yes, in the modsw section's observations (diff line ~449-452: "On the entry page VIN_MSW is blue ... a reader following VIN_MSW across the two pages sees two colours"), and as concern 2 of the report. The entry section's own text still says VIN_MSW takes the blue stroke, which is what was measured there. Stated as a fact; not judged.

### Strengths

- The new stand-in branch is derived from the driving pin's real type through the same library resolution the name check uses, after the model check, and throws with the entry named where it cannot resolve; nothing is defaulted (cross-page-drivers.ts:197-206).
- The 5V_A choice is backed by a three-row measurement (none / TestPoint / PWR_FLAG) recorded in RECORD.md's pf section and in the ruling, and the alternative (a flag home) is marked as an inference, not a measurement.
- The modsw entries carry a negative control: with the driver table overridden to [], /modsw/ reports pin_not_driven on Q2 G and Q3 G (RECORD.md modsw rulings list).
- Each table entry carries a source line naming the model file and line, the design note, and the ruling (repair/tools/cross-page-drivers.ts).
- Replay reaches every sha256 from a new directory, including the Task 7a pages after the table change.

### Issues

#### Critical (Must Fix)

None.

#### Important (Should Fix)

None.

#### Minor (Nice to Have)

1. draughting/pages/cross-page-drivers.ts:11 (file header, unchanged by the diff) still says "A PWR_FLAG is not the stand-in: these are signal nets, not power nets", and line 85 calls the table "the signal nets whose driver is on another page". Both are now contradicted by standInKind in the same file (line 188 onward). one-block-root.ts was amended with an "EXCEPT"; this header was not. A stale cause in the shared tool's header is what CLAUDE.md warns about. Fix: amend the header sentence to name the power_out exception.
2. No re-runnable control for the new branch. No test or control script references standInKind or one-block-root.ts (grep of tests/), and the pedal has no erc-control.sh. The three-row 5V_A measurement and the refusal at one-block-root.ts:77-79 (flag home plus power_out driver) live only in prose. CLAUDE.md: a measurement goes in a tool or test that re-runs it. Fix: a pedal control (or a module-style erc-control step) that runs the TestPoint override on pf and asserts power_pin_not_driven, and one that declares 5V_A a flag home and asserts the refusal.
3. The refusal is narrower than the ruling's wording. decisions.md says "one-block-root.ts refuses a net that has both a flag home and a power_out driver entry"; the code refuses only while building the root of a block that reaches the net, is not the driving block, and whose `flagged` set (homes elsewhere than this block) contains it (one-block-root.ts:56, 77). A flag home on the reading page itself (e.g. 5V_A homed on pf) would not be refused there; that case would instead surface as a pin_to_pin ERC error on that page (two power_out), so it is loud, not silent. Fix: either reword the ruling, or move the check into tables.ts so it runs once per board.
4. one-block-root.ts:86 calls standInKind a second time per entry for the log line, re-reading the symbol library; the kind computed in the loop could be kept. Cosmetic.
5. Pre-existing and recorded by the implementer, not introduced here: the pedal block tests cite decisions.md by line number, which is what forced f6e6304's deletion of the cross-reference; and the embedded extends symbols (U2, Q2, Q3) export the parent's generic fields (recorded in RECORD.md with what would settle it).

### Assessment

**Task quality:** Approved

**Reasoning:** Both pages verify with 0 model disagreements, 0 wrong-net ports and 0 ERC errors under their one-block roots, replay byte-identically from an empty directory, and the shared-tool change makes a PWR_FLAG stand-in only for a model-checked power_out pin, leaving every module stand-in a TestPoint. The remaining items are a stale header sentence, an untested branch, and a ruling sentence broader than its code.

erc-control.sh (module), run at f6e6304: exit 0, "erc-control.sh: every control came out as stated" (log rev7b/ercc.log in my scratch directory).
