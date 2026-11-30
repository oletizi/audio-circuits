Task 7c review: the 7b minors 1-3, the multi-unit page-tool change, and the h7-pedal prail and ldo_vmid pages (f6e6304..19414c9)

Reviewer scope: electrical and procedural facts only. No statement here evaluates a drawing (EVALUATING-DRAWINGS.md).
Read in one pass from the review package diff (non-sheet hunks in full; the .kicad_sch/.svg/op-list JSON hunks are generated and were checked by replay, not read). Outside the diff, one focused check per named risk, listed with each. Scratch: /private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/rev7c/ (logs and scripts named below). Working tree untouched (git status clean after all runs).

### Spec Compliance

- FAIL (one item): Issues found. Part 7c's deliverables are present - 7b minors 1-3 closed (a378f10), both pages committed with op-lists under repair/prail/ and repair/ldo_vmid/, replay.sh extended, verify.sh exits 0 on each, renders committed, RECORD.md sections with status UNREVIEWED and their rulings, pushed. But the ldo_vmid record states a cause that is false, produced by a shared repair tool the multi-unit change did not convert: see Important 1.
- Deviation, recorded by the implementer: both pages land in one commit (19414c9), where the brief's step 2 commits each page. Minor 5.
- CANNOT VERIFY FROM DIFF: bun test, typecheck, the port-execution verify.sh (17 PASS) and the carrier sha256 at 19414c9. Claimed in the report; not re-run (reviewer instructions).

### Checks run (one per named risk)

(1) verify.sh on both committed pages (verify-prail.log, verify-ldo_vmid.log): both exit 0.
- prail: sha256 f440c0c3...5780. componentIdentity 0, netMembership 0, pinIdentity 0, values 0, footprints 0 (20 undeclared). Port labels 0 of 5 on the wrong net. sheet /prail/: errors 0, warnings 0. Stub PWR_FLAGs on GND, VIN_MOD; stand-ins PF_TRIP, PF_ON (TestPoints). "no ERC error excused by a declared allowance".
- ldo_vmid: sha256 584cdc4c...6ecd. 0, 0, 0, 0; footprints 0 (17 undeclared). Port labels 0 of 6 on the wrong net. sheet /ldo_vmid/: errors 0, warnings 0. Stub PWR_FLAGs on GND, VIN_A; stand-ins none. No allowance excused anything.

(2) The multi-unit change to the shared page tools (663ed13):
- Single-unit path, by reading: page.py instance_key returns the bare reference when a reference has one instance (page.py diff lines 37167-37170), and place_ops then emits the same two ops in the same order as before (37215-37218); text_edits.py keys the same way (37349-37351); pins.py's cross-check now iterates instance_pins, which for a symbol whose sub-symbols are all unit 0 or 1 returns the same pins as lib_pins[lib_id] (kicad_sheet.py instance_pins: it filters on unit only, not body style, as lib_pins did not).
- Measured (pinpoints_cmp.py): old pin_points (every library pin at every instance) against new, over every .kicad_sch under drafted/, docs/research/, tests/fixtures/ and circuits/: 55 sheets, 53 identical, 2 differ, 0 failed. The two are ldo_vmid (52 -> 45) and tests/fixtures/dual-opamp-board (25 -> 18), the only multi-unit sheets. This corroborates the report's 51-sheet claim on a wider set.
- Module replay into a fresh directory (replay-module.log): exit 0; 14 "byte-identical" lines, every block sheet, the root and the .kicad_pro; "every block sheet is unchanged by the root's assembly". verify-root.sh on the module: "every check passed". The owner-approved module pages are unchanged by this change.
- NOT converted: draughting/pages/net_strokes.py:27-31 still places every library pin of an entry at every instance (`lib = sheet.lib_pins()`, keyed `ref.number`, last instance wins). See Important 1.

(3) The pedal erc-control.sh, positive and negative (ercc-pedal.log, ercc-nocheck.log, ercc-notype.log):
- As committed: exit 0, all six controls "came out as stated" (control 1 PWR_FLAG stand-in and /pf/ 0/0; controls 2 and 3 fail on "Symbol U1 Pin 6 [VDD, Power input, Line]"; 4 refused by tables.ts, verify.sh at its tables step, and one-block-root.ts; 5 refused; 6 passes).
- Mechanism removed, board-wide refusal (scratch copy of the repository, `checkPowerDriversUnflagged` calls removed from tables.ts and one-block-root.ts): controls 1-3 pass, then "CONTROL FAILED - tables.ts accepted 5V_A with a flag home on pf and a power_out driver"; exit 1.
- Mechanism removed, stand-in type (scratch copy, standInKind always "test_point"): "CONTROL FAILED - the committed pf page did not verify", for the right reason: stand-in "5V_A (for ldo_vmid U4 OUT)" with no PWR_FLAG, /pf/ power_pin_not_driven on U1 Pin 6; exit 1.
- (A first attempt failed control 1 for an environmental reason - selftest needs `git rev-parse` and the copy was not a repository; re-run after `git init` in the copy. Recorded so the first log is not misread.)
- So the controls do fail without each mechanism, and pass with it.

(4) Pedal replay into a fresh directory (replay-pedal.log): exit 0, "replay.sh: every sha256 reached". interface 963777f3...822a, entry 5352fd5b...0736, pf 7096a9be...2385, modsw 89ed82bc...9dc2 (unchanged), prail f440c0c3...5780, ldo_vmid 584cdc4c...6ecd; each "byte-identical to the committed sheet"; sym-lib-table matches.

(5) RECORD.md (diff lines 106-515):
- Sheets table carries both sha256s, matching verify.sh and the replay; status rows UNREVIEWED (Task 7c); each section opens "Status: UNREVIEWED" with its sha256.
- Ruling ids: grep of circuits/h7-platform/pedal/prail.ts gives CR-PEDAL-BLOCKS, CR-PEDAL-POWER-READINGS, R-25, R-44, R-45, R-52, R-58 - all in the prail section's list. ldo-vmid.ts gives CR-PEDAL-BLOCKS, CR-PEDAL-POWER-DATASHEET-ENDS, CR-PEDAL-POWER-READINGS, CR-PEDAL-SYMBOL-TPS7A4901, CR-PEDAL-TEST-PADS, D3, G245 - all in the ldo_vmid section (G245 named as the owner's decision).
- Field tables for U3 (embedded vs installed TPS62933F, extends TPS62933) and Q4 (vs 2N7002, extends Q_NMOS_GSD); U3's row states the embedded Description is the PFM TPS62933's and the fitted part the FCCM TPS62933F, and the export trap is named.
- U4 pin-name observation recorded as a fact about the project symbol (RECORD.md ldo_vmid "What the page shows", and report concern 1).
- No quality claim: grep of the RECORD hunk for better, best, good, clean, readable, legible (and clear, tidy, neat): 0 matches.
- One factual slip: Minor 2 (OUT_A/OUT_B).

(6) U5 on ldo_vmid (u5_units.py): three instances of h7-platform:OPA1688xD - unit 1 at (238.76, 78.74) with pins 1, 2, 3; unit 2 at (238.76, 99.06) with pins 5, 6, 7; unit 3 at (180.34, 86.36) with pins 4, 8; all rotation 0. Project symbol (h7-platform.kicad_sym:2152 onward): OPA1688xD_1_1 OUT A 1 output, -IN A 2 input, +IN A 3 input; _2_1 +IN B 5, -IN B 6, OUT B 7; _3_1 V- 4 power_in, V+ 8 power_in. akcli nets on the page: VMID_L [U5.1, U5.2], VMID_R [U5.6, U5.7], VMID_IN_L reaches U5.3, VMID_IN_R U5.5, VIN_A U5.8, GND U5.4. So A is on VMID_L, B on VMID_R, as ldo-vmid.ts:24 and :81 say, pin numbers per the project symbol.

(7) kicad_sheet.py (666 -> 701 lines): the 35 added lines are instance_pins (kicad_sheet.py:614-649), most of it a copy of lib_pins' pin-construction loop (kicad_sheet.py:506-523). It could be placed elsewhere cheaply, and it could shrink rather than move: record each pin's unit once inside lib_pins (the sub-symbol name it already walks) and make instance_pins a filter over lib_pins()[s.lib_id], or move instance_pins with the unit parse into a small sibling module. Either is a contained edit with the 55-sheet comparison above as its check. See Minor 1.

### Strengths

- Minor 3 was closed by moving the check, not by rewording the ruling: checkPowerDriversUnflagged (cross-page-drivers.ts) runs board-wide in tables.ts and again on the table one-block-root.ts actually uses, so an override is held to it; the pre-change gap (5V_A homed on the reading page passed) was measured before the fix and is now a control.
- erc-control.sh asserts the reason for each failure (the exact ERC item, the "TEST OVERRIDE" announcement, the refusal text), so a control cannot pass by failing for an unrelated cause; and its controls demonstrably fail with each mechanism removed.
- The decisions.md amendment is appended as one bullet at the end of the ruling, leaving every line cited by tests in place, and says why it is not inline.
- The multi-unit placement refuses a rotation or mirror on a unit rather than emitting a set_component_transform that would act on the wrong instance (page.py place_ops), and names the akcli limit.
- The single-unit invariance was measured across the repository's sheets, not asserted; my wider run agrees.
- The VIN_MOD and VIN_A flag homes each carry the ERC finding and a survey of every pin on the net in pwr-flag-homes.ts.

### Issues

#### Critical (Must Fix)

None.

#### Important (Should Fix)

1. draughting/pages/net_strokes.py:27-31 was not converted to multi-unit, and the ldo_vmid record states a false cause because of it. net_strokes.py builds `member_points` from `sheet.lib_pins()[s.lib_id]` for every instance, keyed `ref.number`, so U5's pins 1-3 and 5-7 are placed relative to whichever U5 instance comes last (the supply unit). Measured on the ldo_vmid draft (build/draw/h7-pedal/ldo_vmid/ldo_vmid.kicad_sch, sha256 4ab75dd0..., the replay's draft; script u5_strokes.py, wstroke.py): net_strokes puts U5.1 at (53.34, 87.63) with 0 wires ending there, where the unit's own pin is at (116.84, 106.68) with 1 wire; likewise U5.2, U5.6, U5.7. Those draft wires exist and carry stroke `(color 130 50 170 1)`. So VMID_L and VMID_R were missing from net_strokes.json because of the tool, not because the draft drew nothing. drafted/h7-platform/h7-pedal/repair/ldo_vmid/layout.py:109-111 says "VMID_L and VMID_R join each unit's OUT to its own -IN, and the draft carries no wire on either", and RECORD.md:912 says "VMID_L and VMID_R, which the draft drew no wire for": both false. The hand-written UNDRAWN_STROKES entries for them (layout.py:119-120) stand in for what the tool should have read. Page bytes are unaffected - the hand value equals the draft's stroke - so no page is withheld. Why it matters: a stale/false cause in the record (CLAUDE.md, "a stale cause is worse than a stale count"), and the shared tool will mis-seed any later multi-unit part, where the hand value may not match. Fix: use `sheet.instance_pins(s)` in net_strokes.py's member_points loop, delete VMID_L and VMID_R from ldo_vmid's UNDRAWN_STROKES (text_edits.py:37 refuses an UNDRAWN entry for a net the draft draws, so it will force this), regenerate net_strokes.json, correct layout.py's comment and RECORD.md:912, and confirm replay still reaches 584cdc4c... and the module's shas.

#### Minor (Nice to Have)

1. draughting/measure/kicad_sheet.py:614-649: instance_pins re-implements lib_pins' pin parse (kicad_sheet.py:506-523) with weaker output: it does not set Pin.name (u5_units.py printed name None for every U5 pin), and it skips lib_pins' require_complete count check. A later caller reading `.name` from pin_points' source would get None silently. Fix as in check (7): tag each Pin with its unit in lib_pins and filter, which also removes the growth.
2. RECORD.md:978: "U5A's and U5B's pin names OUT_A and OUT_B" - the symbol's names are "OUT A" and "OUT B" (ldo_vmid.kicad_sch:544, :648; h7-platform.kicad_sym:2264, :2368). A transcription slip in a fact.
3. kicad_sheet.py instance_pins returns [] when the instance's lib_id has no lib_symbols entry. This preserves the old `table.get(s.lib_id, [])` behaviour, so it is not new, but a placed symbol with no library entry is a malformed sheet and a silent empty is the fallback CLAUDE.md forbids. Out of this task's scope to change; noting it because the function is new.
4. 7b Minor 4 is still present: one-block-root.ts's last lines call standInKind a second time per entry for the log line. Cosmetic; was not in 7c's list.
5. Both pages in one commit (19414c9) where the brief's step 2 commits each page; the report states the deviation and the reason. Procedural only.

### Assessment

**Task quality:** Needs fixes

**Reasoning:** Both pages verify (0 model disagreements, 0 wrong-net ports, 0 ERC errors on the block sheets), replay byte-identically with the four earlier pedal pages and all module sheets unchanged, and the new controls fail without each mechanism. One shared repair tool, net_strokes.py, was missed by the multi-unit conversion, and the ldo_vmid record carries a false cause as a result; it does not change page bytes but should be fixed before the next multi-unit part.
