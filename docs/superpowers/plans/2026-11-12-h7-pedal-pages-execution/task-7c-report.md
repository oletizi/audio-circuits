Task 7c report: the 7b review minors 1-3, then the h7-pedal prail and ldo_vmid pages

RENDERS FIRST (150 dpi PNG, white background)
- prail: /private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/t7c/final/prail-white.png
- ldo_vmid: /private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/t7c/final/ldo_vmid-white.png
- Committed SVGs: drafted/h7-platform/h7-pedal/prail.svg, drafted/h7-platform/h7-pedal/ldo_vmid.svg

Both pages are UNREVIEWED. Nothing was sent to the owner.

STATUS: DONE_WITH_CONCERNS (concerns at the end; none withholds a page)

COMMITS (pushed to origin feature/digital-pedal-platform; no AI attribution)
- a378f10 h7 pedal: the power_out stand-in's refusal runs board-wide, with its controls (Task 7c)
- 663ed13 draughting: place, pin and measure a multi-unit part unit by unit (Task 7c)
- 19414c9 h7 pedal: the prail and ldo_vmid pages (Task 7c)
Deviation: both pages are in one commit (19414c9), not one each. Their replay.sh, RECORD.md and
pwr-flag-homes.ts edits were made together, and I did not split them by hand.

STEP 1: 7B REVIEW MINORS 1-3 (a378f10, alone)
1. Stale header.
   - draughting/pages/cross-page-drivers.ts: the header now names the power_out exception
     (CR-PEDAL-CROSS-PAGE-POWER-DRIVERS) and checkPowerDriversUnflagged. It no longer says "A PWR_FLAG
     is not the stand-in". importTable's description no longer says "the signal nets".
   - The same "signal net" wording is amended in tables.ts, erc-one-block-root.sh and TOOLING.md
     (C3, the tables paragraph).
2. Re-runnable control: drafted/h7-platform/h7-pedal/repair/tools/erc-control.sh, in the module's
   shape. Six controls, all "came out as stated":
   - (1) the committed pf page verifies, with 5V_A stood in for by a PWR_FLAG;
   - (2) the driver table overridden to a PASSIVE driving pin on 5V_A (ldo_vmid TP5 pin 1), so the
     stand-in is a TestPoint: verify.sh fails with power_pin_not_driven on "Symbol U1 Pin 6 [VDD, Power
     input, Line]". How a TestPoint is forced: standInKind reads the stand-in from the pin's type. A
     capacitor could not be used, because the model keys its pins a/b and the entry needs a symbol pin
     number;
   - (3) the table overridden to none: the same failure;
   - (4) a scratch copy of the board directory with 5V_A homed on pf, the reading page: refused by
     tables.ts, by verify.sh at its tables step, and by one-block-root.ts for pf;
   - (5) 5V_A homed on the root: refused by tables.ts;
   - (6) the committed tables pass.
3. Refusal scope: the check was moved, not the ruling reworded.
   - checkPowerDriversUnflagged (cross-page-drivers.ts) refuses a power_out driver's net that has a
     flag on ANY page (a shared home anywhere, or a private flag).
   - tables.ts runs it once per board, on the committed tables; tables.ts is the first step of
     verify.sh and verify-root.sh. one-block-root.ts runs the same function on the table it uses, so a
     test override is held to it too. The block-scoped check is removed.
   - Measured before the change: HEAD's one-block-root.ts, run for pf on a copy of the tables homing
     5V_A on pf, exited 0 and placed the PWR_FLAG stand-in. Measured after: control 4 refuses it.
   - decisions.md: one appended "Amended" bullet at the end of CR-PEDAL-CROSS-PAGE-POWER-DRIVERS. It
     records the scope change and the controller's adoption at the 7b review. No line above it moved
     (the highest decisions.md line any test cites is 2166; the ruling starts at 2171).
- Module unchanged after this step: erc-control.sh "every control came out as stated"; verify-root.sh
  "every check passed"; tables.ts prints the same line for the module; pages-tables.test.ts 7 pass.

SHARED-TOOL CHANGE FOR A MULTI-UNIT PART (663ed13)
ldo_vmid's U5 (h7-platform:OPA1688xD, units A, B and supply) is the first multi-unit part on a block
page. The page tools assumed one instance per reference:
- page.py: layout.py keys a unit as `<ref>:<unit>` (instance_key, instance_keys).
  - place_ops moves each unit by move_component with its `unit`.
  - It refuses a rotation or mirror on a unit, because akcli 0.22.0's set_component_transform has no
    unit field and acts on the first instance of a reference (read in akcli's
    writers/handlers/components.py).
- pins.py: the lib_symbols cross-check reads only the instance's own unit's pins. The per-reference
  table merges the units (akcli's `component U5` already returns all eight pins, each with its owner
  unit).
- text_edits.py: fields are keyed by `<ref>:<unit>`.
- draughting/measure/kicad_sheet.py: new instance_pins.
  - pin_points and pin_points_by_ref used to place every unit's pins at every instance. On the
    ldo_vmid draft that gave 52 pin points where there are 45.
  - Checked old against new on 51 sheets (every .kicad_sch under drafted/, docs/research/ and
    tests/fixtures/, plus the six pedal drafts). Only the two with a multi-unit symbol differ: the
    ldo_vmid draft, and tests/fixtures/dual-opamp-board (25 -> 18).
  - selftest: 10 controls, every one moved or fired.
- Module after all changes: replay.sh exit 0, every sheet, the root and the .kicad_pro byte-identical;
  verify-root.sh "every check passed"; erc-control.sh "every control came out as stated".

PAGE: prail
- sha256: f440c0c355718e6e280f955abe1ef8df8f2075cf89d5866f3ef854f90ae15780
- verify.sh: exit 0.
  - Model comparison: 0, 0, 0, 0; footprints 0 (20 undeclared).
  - Ports on the wrong net: 0 of 5.
  - Under the one-block root, /prail/: 0 errors, 0 warnings.
  - Under the one-block root, /: 1 label_dangling (the 3V3_P stub) and 2 lib_symbol_mismatch.
  - No allowance excused anything.
  - Stand-ins: PF_TRIP and PF_ON (TestPoints, for pf U2). Stub flags: GND and VIN_MOD.
- Paper: the draft overshot east by 81.873 mm; the page fits US Letter. No block needed splitting.
- Measures, draft -> page:
  - crossings 5 -> 0; T-meetings 13 -> 0;
  - orphan junctions 0 of 13 -> 0 of 27; tees without a dot 10 -> 0; collinear pairs 7 -> 0;
  - labels 14 on 10 nets (5 global) -> 5, all hierarchical;
  - multi-stroke groups 0 of 14 -> 0 of 12;
  - symbols 20 -> 20; pins 47 -> 47;
  - wires 94 / 1578.61 mm -> 66 / 894.08 mm; corners 22 -> 3; junctions 13 -> 27.
- ERC, the sheet alone: 8 errors, 4 warnings.
  - Errors: pin_not_connected 5 (the hierarchical labels); pin_not_driven 1 (Q4 G); power_pin_not_driven
    2 (U3 VIN, GND).
  - Warnings: isolated_pin_label 2 (PF_ON, PF_TRIP); lib_symbol_mismatch 2.
- Warnings diagnosed: lib_symbol_mismatch on U3 (TPS62933F) and Q4 (2N7002).
  - Each installed symbol is an `extends`: TPS62933F of TPS62933, 2N7002 of Q_NMOS_GSD.
  - Each embedded copy is the parent flattened. Pins and graphics are equal to the parent's; the fields
    are the parent's.
  - U3's embedded Description is the PFM TPS62933's; the fitted part is the FCCM TPS62933F. Q4's has no
    datasheet and no footprint.
  - RECORD.md has field tables for both. Not an electrical fault.
  - The module's power page carries the same TPS62933F warning.
- Table entry: VIN_MOD homed on the root.
  - Why: /prail/ reported power_pin_not_driven on U3 VIN.
  - Survey of h7Pedal(): VIN_MOD's other pins are all passive.

PAGE: ldo_vmid
- sha256: 584cdc4ce97d96875c2c2b76a9504e99997eb1a21623668b7feb7202e6f96ecd
- verify.sh: exit 0.
  - Model comparison: 0, 0, 0, 0; footprints 0 (17 undeclared).
  - Ports on the wrong net: 0 of 6.
  - Under the one-block root, /ldo_vmid/: 0 errors, 0 warnings.
  - Under the one-block root, /: 3 label_dangling (the 5V_A, VMID_L and VMID_R stubs), 2
    isolated_pin_label (5V_A_CODEC) and 4 lib_symbol_issues.
  - No stand-in: this page is 5V_A's driving block.
- Paper: the draft overshot east by 10.753 mm; the page fits US Letter.
- Measures, draft -> page:
  - crossings 6 -> 1; T-meetings 0 -> 0;
  - orphan junctions 0 of 15 -> 0 of 26; tees without a dot 0 -> 0; collinear pairs 0 -> 0;
  - labels 15 on 10 nets (5 global) -> 6, all hierarchical;
  - multi-stroke groups 0 of 15 -> 0 of 11;
  - symbol instances 19 -> 19; pins 46 -> 46;
  - wires 85 / 894.08 mm -> 78 / 1004.57 mm; corners 26 -> 15; junctions 15 -> 26.
  - The draft's 894.08 mm and prail's page 894.08 mm are equal. I re-measured each separately with
    counts.py, and both read 894.08.
- The one crossing: C27's drop to GND crosses the FB row. This follows from U4's pin order: NR/SS sits
  between OUT and FB, which are joined outside the body through R19 and C28.
- Warnings diagnosed: lib_symbol_issues 4, on U4 and on U5's three units.
  - The cause: the h7-platform library is not in the configuration, because a block page has no
    .kicad_pro. The pf page's U1 carries the same warning.
- Table entry: VIN_A homed on the root.
  - Why: /ldo_vmid/ reported power_pin_not_driven on U4 IN. U5's V+ is power_in too.
  - Survey of h7Pedal(): no power output on VIN_A.
- The 5V_A entry was checked against this page:
  - U4 pin 1 is named OUT and typed power_out in the embedded symbol (sheet line 897), and is drawn on
    5V_A;
  - the entry's source, ldo-vmid.ts:66, is U_LDO's part line.

WHAT CHANGED ON THE EARLIER PAGES: bytes unchanged
- verify.sh on interface, entry, pf and modsw: exit 0 each; each block sheet at 0 errors and 0 warnings;
  each sha256 unchanged.
- Only their one-block roots' `/` counts moved, from the new VIN_MOD and VIN_A stub flags:
  - entry: label_dangling 2 -> 1;
  - modsw: label_dangling 2 -> 1;
  - interface: `/` reads 0 errors, 66 warnings.

RECORD.md, REPLAY.md, REPLAY
- RECORD.md:
  - sheet rows and status rows for both pages (UNREVIEWED);
  - a "The tables after Task 7c" section;
  - the multi-unit placement, in "How the pages are repaired";
  - a section for each page, with every ruling id prail.ts and ldo-vmid.ts cite, among others:
    - prail: CR-PEDAL-BLOCKS, R-25, R-44, R-45, R-52, R-58, CR-PEDAL-POWER-READINGS;
    - ldo_vmid: CR-PEDAL-BLOCKS, D3, CR-PEDAL-SYMBOL-TPS7A4901, CR-PEDAL-POWER-READINGS,
      CR-PEDAL-POWER-DATASHEET-ENDS, CR-PEDAL-TEST-PADS, and G245, named as the owner's decision;
    - the PWR-xx items and EC-QPEN-RESET are named as design notes, not rulings;
  - the extends field tables;
  - before/after tables;
  - observations;
  - no quality words.
  - A byte count of RECORD.md finds 0 NUL bytes.
- REPLAY.md: the two end rows; the erc-control.sh row.
- The erc-allowances.ts header now covers six pages.
- replay.sh:
  - REPAIRED gains prail and ldo_vmid; PAGE_PRAIL and PAGE_LDO_VMID; two repair_block calls.
  - Replayed into a new empty directory: exit 0, "replay.sh: every sha256 reached".
  - Each of these was byte-identical to its committed sheet: interface 963777f3..., entry 5352fd5b...,
    pf 7096a9be..., modsw 89ed82bc..., prail f440c0c3..., ldo_vmid 584cdc4c....

DRAWING CHOICES (recorded in each layout.py and RECORD.md)
- prail:
  - one band between the VIN_MOD and GND rows, with the input capacitors at the west;
  - the EN network hangs from the EN row; U3 sits mid-page; the output at the east;
  - PF_ON and PF_TRIP take modsw's teal, so the PF family has one colour on both pages.
- ldo_vmid:
  - one band, read west to east as two sections (the LDO, then VMID);
  - the 5V_A and 5V_A_CODEC labels sit mid-page, at the LDO section's east end, pointing east;
  - VMID_L and VMID_R take the VMID family's purple;
  - U5's units at rotation 0.
- Fields and parts were moved after renders (each move is listed in layout.py). The 300 dpi crops of the
  changed regions were looked at.

CHECKS (after the last commit)
- bun run typecheck: clean.
- PEDALS_REPO=... port-execution verify.sh: 17 PASS, 0 FAIL.
- Carrier sha256 c9355a88d72d589edccc457b3648e0141baf9f5cceb231adb94c3af69061d8f8: unchanged.
- Module: replay.sh exit 0, all byte-identical; verify-root.sh passes; erc-control.sh as stated.
- Pedal erc-control.sh: every control as stated (re-run after the table's new form).
- bun test: 3266 pass, 1 fail. The failure is the pre-existing tests/stripboard/temp-scratch.test.ts,
  flagging only "schgen-trial/comparator-controls.test.ts: 1 unnamed site(s)".
- make draught-doctor was not re-run; the 7a run stands. Both drafts matched their recorded sha256.

CONCERNS
1. On ldo_vmid, U4's project symbol (h7-platform:TPS7A4901DGN) draws pin names that run into each
   other across its small body: NC/NR/SS, and the vertical DNC and GND into OUT. That is the symbol's
   own geometry (CR-PEDAL-SYMBOL-TPS7A4901 moved pins 3, 6 and 7 to the body edge), not placement.
   Recorded as an observation. Changing the symbol would change the project library, which other tests
   check.
2. The extends trap (copperhead embeds the parent's fields) now covers U3 and Q4 as well. U3's library
   description names the PFM part where the FCCM part is fitted.
3. Shared-tool changes beyond the brief's list: multi-unit placement in page.py, pins.py and
   text_edits.py, and kicad_sheet.instance_pins. They were needed to draw U5. The module's results are
   unchanged.
4. File size: draughting/measure/kicad_sheet.py is 701 lines (it was already over 500 before this task).
5. Stroke colours across pages: VIN_MOD is purple on modsw and default on prail, the same per-page
   family colouring as 7b's VIN_MSW. Recorded as an observation.
6. The render.sh PNG on this machine has an off-white page (245,244,239). The white PNGs above replace
   that exact colour with white, from the same 150 dpi PDF.
7. The pedal pages are still not registered in tests/circuits/drafted-render-binding.test.ts (7a
   concern 1).
8. CLAUDE.md drift: spot check only, not a full diff. Five passages of the injected copy were each found
   once on disk; a control phrase was found 0 times. The file was last changed 2026-11-01.
9. Pre-existing failures, not mine to fix: temp-scratch.test.ts; make check at boards/pt2399-core (not
   re-run).


FIX ROUND 1 (review: task-7c-review.md)

STATUS: DONE. Commit da25117, pushed (no AI attribution). No sheet changed: ldo_vmid stays 584cdc4ce97d96875c2c2b76a9504e99997eb1a21623668b7feb7202e6f96ecd.

I1, net_strokes.py:
- draughting/pages/net_strokes.py now seeds each net from sheet.instance_pins(s), each unit's own pins.
  - On the ldo_vmid draft (4ab75dd0...) it now reports VMID_L and VMID_R, each with (color 130 50 170 1).
- The hand-written VMID_L and VMID_R entries in ldo_vmid/layout.py UNDRAWN_STROKES are deleted. The comment now states the real cause.
- net_strokes.json is regenerated: it gains the two nets, with the same stroke.
- RECORD.md: the false cause ("which the draft drew no wire for") is struck. The multi-unit repair note now names net_strokes.py.
- The ldo_vmid sheet bytes are unchanged, as predicted.

Same-pattern grep over the shared tools (every lib_pins and lib_symbols reader in draughting/ and tools/draught/):
- net_strokes.py: fixed.
- selftest.py's pin-on-wire control: converted to instance_pins. Its sheet is single-unit, so the result is unchanged ("10 controls, every one moved or fired").
- No other tool places every library pin at every instance. paper_fit.py reads body coordinates only; junction_audit.py and counts.py already use pin_points.
- kicad_sheet.lib_graphics still takes the extent over all units. It is a symbol-level extent, not placed pins, and was left.

A test that would have caught it: tests/draught/net-strokes-multi-unit.test.ts.
- It runs net_strokes.py on the committed dual-op-amp fixture and expects IN_A, IN_B, OUT_A, OUT_B, VCC and VEE.
- It passes on the converted tool.
- With the previous net_strokes.py swapped in, it fails: that tool found VCC and VEE only.

Minors taken:
- M1: kicad_sheet.lib_pins now tags each Pin with its unit, read from the enclosing sub-symbol; a pin in no sub-symbol is refused. instance_pins is now a filter over lib_pins, so its pins carry names and pass lib_pins' count check. kicad_sheet.py is 695 lines.
  - Over 61 sheets (drafted/, docs/research/, tests/fixtures/, circuits/, and the six pedal drafts): pin points equal 663ed13's on all 61; they differ from f6e6304's only on the three multi-unit sheets; 0 parse errors; lib_pins numbers and names are unchanged.
- M2: RECORD.md now spells the names "OUT A" and "OUT B", as the symbol does.

Minors not taken:
- M3: the empty list for a lib_id with no entry is kept as before. Out of scope.
- M4: standInKind is still called twice. Cosmetic.
- M5: the one-commit deviation is a record of the past.

Checks after the fix:
- Pedal replay into a new directory: exit 0, "every sha256 reached". interface 963777f3..., entry 5352fd5b..., pf 7096a9be..., modsw 89ed82bc..., prail f440c0c3... and ldo_vmid 584cdc4c... are each byte-identical to the committed sheet.
- Module replay into a new directory: exit 0, 14 byte-identical.
- Module verify-root.sh: "every check passed".
- Module erc-control.sh: "every control came out as stated".
- verify.sh on the committed ldo_vmid page: exit 0, /ldo_vmid/ 0 errors and 0 warnings.
- Pedal erc-control.sh: "every control came out as stated".
- typecheck: clean.
- bun test on tests/draught/, tests/kicad/multi-unit.test.ts and temp-scratch: 128 pass, 1 fail. The failure is the pre-existing temp-scratch one, flagging only comparator-controls.
