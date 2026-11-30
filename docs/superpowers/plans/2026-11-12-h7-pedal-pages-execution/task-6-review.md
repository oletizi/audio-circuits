Task 6 review: the pedal's power group (6b78dad..2511ae1)

Reviewed in passes from the diff file. I read the cited lines on disk in docs/h7-platform (power.md, schematic-checklist.md, parts.md, bypass-relay.md, analog.md, decisions.md), the inventory §1.2/§1.3 B1-B5, circuits/h7-platform/module/power.ts, pedal/nets.ts, pedal-parts.ts (OPA1688), and lib/kicad from-network.ts and symbol-library.ts, for the named risks only. I ran no tests.

### Spec Compliance

- ✅ Spec compliant, with one recorded deviation and one gap in the rulings (Important 1).
  - The five block files exist, as do the per-block tests, the board wiring in pedal-board.ts:48-68 and the group net tests (h7-pedal.test.ts:1544-1589).
  - Deviation: the per-block tests are in five new files instead of h7-pedal.test.ts. The report flags this, and it keeps each commit green and every file under 500 lines. Acceptable.
- ⚠️ Cannot verify from the diff:
  - That `sharedNet` (nets.ts) refuses an unknown name. The test relies on it.
  - That `pinKey` gives a single-unit part its bare pin name, so the module's `symbolProblems` keys are unchanged. The report says the module tests pass. The controller should confirm by running `bun test tests/circuits/h7-module`.

### Strengths

- tests/circuits/h7-pedal-expect.ts:71-88. Each expectation is written from the documents. Each citation is read off disk and must contain the quoted text. The block must hold exactly the expected parts. A citation that does not say what it is used for therefore fails the test. This is a real transcription check, not a mirror of the model.
- Pin maps checked against the data-sheet pinouts:
  - TPS3808 DBV: 1 RESET, 2 GND, 3 MR, 4 CT, 5 SENSE, 6 VDD.
  - SN74LVC2G14 DBV: 1 1A, 2 GND, 3 2A, 4 2Y, 5 VCC, 6 1Y.
  - TPS7A4901 DGN: 1 OUT, 2 FB, 3 NC, 4 GND, 5 EN, 6 NR/SS, 7 DNC, 8 IN.
  - TPS62933F: the PWR-06 pin-level at chk:124.
  - AOD4185: 1 G, 2 D, 3 S.
  - AO3400A and 2N7002: 1 G, 2 S, 3 D.
- The data-sheet-derived GND ends are cited by document, revision, page and URL, as the constraints require: C_PFS, C_PFCT, C_NR, C_FF (pf.ts:518-524, ldo-vmid.ts:352-356).
- AWAITING_NETS is a narrow, tested construction state. h7-pedal.test.ts:1546-1551 refuses an entry that reaches more than one pin or whose blocks are all built. It is recorded in CR-PEDAL-NETS (decisions.md diff line 679).

### Named-risk checks

(1) Transcription. I spot-checked 24 parts across all five blocks against the lines on disk, for value, every pin's net and MPN. All agree.
- entry:
  - FB_IN position: decisions.md:1909.
  - C_SCH on VIN and C_PROTHF on VIN_A: decisions.md:1910-1911.
  - D_AIN and D_MIN anodes on VIN_FB: power.md:26-27, decisions.md:1909.
  - C_BULK x4 on VIN_A, + side: power.md:29, :113.
  - C_PROT: power.md:114.
  - R_VBLD VIN to GND, 1206W4F1002T5E: power.md:121, parts.md:73.
- pf:
  - R_PFT1 VIN to clamp, R_PFT2 clamp to SENSE, R_PFB to GND, D_PFCL GND to clamp, all with their MPNs: power.md:121, parts.md:64, :67-69.
  - U_PF VDD and MR on 5V_A: power.md:121.
  - R_PFPU to 5V_A: bypass:184.
  - U_PFINV A makes PF_TRIP and B makes PF_ON: bypass:185.
  - The pull-downs: bypass:186.
- modsw:
  - R_MSWT, R_MSWB, C_SS, D_SS, R_SSR, C_GS, D_GS and R_GSB, each with its ends and MPN: power.md:147-151, parts.md:64-66, :75-77.
  - Q_MSW source on VIN_MSW, drain on VIN_MOD: power.md:147-148.
- prail:
  - Input 2 x 10 uF + 100 nF: power.md:272.
  - L 74439346047: power.md:376.
  - 3 x 22 uF + 100 nF: power.md:377.
  - Feedback: power.md:378.
  - C_SS 33 nF: power.md:379, parts.md:90.
  - The EN network: power.md:85, parts.md:78-81, :85.
- ldo_vmid:
  - U_LDO pin-level: chk:129.
  - Feedback, CIN, COUT, CNR and CFF: power.md:474, parts.md:57, :83-84.
  - R_5VA: power.md:489, chk:138.
  - Divider and node capacitor: chk:130, analog.md:148.
  - Follower inputs: chk:131.
  - V+ on VIN_A: power.md:33.
  - Decoupling: chk:132.
- I found no part, value or connection that its cited line contradicts.

(2) The flagged inferences.
- Q_MSWD source on GND (modsw.ts:489): a defensible reading.
  - power.md:156 is "(VS - 1.7 V) / R_MSWB". The gate sits on its plateau 1.7 V below the source, so R_MSWB's far end is at 0 V when Q_MSWD conducts.
  - An N-MOSFET driven from a GND-referenced logic net (PF_ON) has no other source node in the block.
- Q_VDIS source on GND (modsw.ts:497): a defensible reading.
  - power.md:162 gives tau = 10 ohm x 220 uF, a discharge to 0 V through R_VDIS alone.
  - power.md:60 draws "Q_VDIS + R_VDIS 10 ohm: discharges VIN_MOD".
- R_VDIS on the VIN_MOD side (modsw.ts:499): a choice, not a reading.
  - No line orders the pair, and power.md:60's ASCII drawing does not settle it.
  - Electrically the two orders are the same circuit. In both, the FET blocks the full VIN_MOD when off and R_VDIS takes the pulse when on.
  - It should be a recorded controller ruling. See Important 1.
- U_PRAIL without the module's input filter (prail.ts:596-599): a defensible reading, strongly supported.
  - power.md:30 calls L_FILT, C_BIN1/2, C_BINHF, R_DAMP and C_DAMP "The module's own input network". power.md:270 places them as §4.2's input branch, separate from §5.2's buck (power.md:374-381).
  - power.md:272 counts U_PRAIL's VIN_MOD capacitance as "2 x 10 uF + 100 nF at most", with no filter capacitance.
  - power.md:59 draws U_PRAIL straight off VIN_MOD.
  - Even so, "copied" is the brief's own word, so the scope reading belongs in a ruling, not only in a module comment. See Important 1.

(3) U_VMID. It is one whole dual in ldo_vmid (ldo-vmid.ts:420-422):
- unit A: in+ VMID_IN_L, in- and out on VMID_L;
- unit B: the same on VMID_R;
- v+ on VIN_A and v- on GND, at package level.

pedal-parts.ts:49-57 carries symbolPins in Task 1's shape: A {out 1, in- 2, in+ 3}, B {in+ 5, in- 6, out 7}, package {v- 4, v+ 8}. The test asserts the unit wiring and A/out = 1, B/out = 7 (h7-pedal-ldo-vmid.test.ts:1199-1207). This matches chk:131 and chk:132 (V+ pin 8, V- pin 4).

(4) Group net test.
- h7-pedal.test.ts:1576-1581 pins SHARED_NETS against §1.2:
  - VIN_A: entry, ldo_vmid, in_fe, out (B1, B5, B9, B11).
  - VIN_MOD: modsw, prail, interface (B3, B4, B18).
  - 5V_A: pf, ldo_vmid, adc_drv. This is §1.2 less B6, which is CR-PEDAL-NETS' recorded narrowing (decisions.md diff line 677).
  - 3V3_P: prail, jacks_byp, fsw_led, midi_i2c (B4, B12, B15, B17).
- h7-pedal.test.ts:1582-1588 checks that every shared net reaches exactly its built listed blocks, over the root network.
- VIN_MOD is removed from SOCKET_ONLY_NETS (pedal-board.ts:90-91).
- 5V_A_CODEC's interim status is in AWAITING_NETS (pedal-board.ts:108-111) and is recorded in CR-PEDAL-NETS.
- The test can only check blocks already built. The in_fe, out, adc_drv and so on halves wait for their tasks, which is inherent.

(5) Shared helper (tests/circuits/h7-module-checks.ts:780-873). I found no weakening.
- `pinsOf` now merges `symbolUnitPins`. `symbolUnitPins` still runs `pinsOf` over every unit node (symbol-library.ts:342), so a pin number declared twice is still refused rather than silently overwritten.
- `everyPin` replaces `allPins` for numbering, so a multi-unit part's unit pins get their own keys. `allPins` is still used for the MCU checks (lines 142, 166).
- `rendered()` strips `_{...}` on both sides only. CR-PEDAL-PIN-MATCH rules this (decisions.md:1723ff, "KiCad's subscript markup `_{…}` is compared rendered"). Case and overbars still compare exactly. It is a no-op for the module's names, which the module tests still pass.
- DATASHEET_PIN_NAMES became a required parameter. Both module callers pass the module's table (h7-module-blocks.test.ts:755, h7-module.test.ts:919).

(6) Quantities. Only PEDAL-POWER-PARTS-TO-MODEL changed (open-items.md diff line 706).
- It splits Modelled from Still to model.
- It states "No rating is re-derived yet, for the modelled parts either".
- Its status stays open: "open — power-group parts modelled; the rest not modelled; no rating re-derived".
- No other row was touched, and no quantity row closed.

(7) Sizes and typing.
- The largest touched file is h7-pedal.test.ts at 298 lines. Every new file is at most 108 lines.
- Grepping the diff's added lines for `as <Type>`, `any` and `ts-ignore` finds none.

### Issues

#### Critical (Must Fix)

None.

#### Important (Should Fix)

1. Choices made without a controller ruling (modsw.ts:449-452 and :499; prail.ts:590-599; pf.ts:527-530; ldo-vmid.ts:347-348).
   - What is wrong: the global constraints require every connection to cite a docs/h7-platform line, a data sheet, or a controller ruling in decisions.md. Four connections are choices the sources leave open, and each is justified only in a module comment:
     - R_VDIS on the VIN_MOD side, with Q_VDIS's drain on the inner node. No line orders the pair.
     - The scope of "copied" for U_PRAIL: the buck's §5.2 network only, without the module's input filter.
     - U_PFINV's channels A and B read as gates 1 and 2.
     - U_LDO pin 3 left open, where chk:129 allows "open or GND".
   - Why it matters: this is the project's "the criteria never come from the producing agent" invariant. A choice justified only by the implementer is the implementer grading its own reading. Each choice is cheap and defensible, but it is not on the ruling channel.
   - Fix: one CR-PEDAL entry in decisions.md, labelled "Controller ruling (the owner may override)", recording each choice and its cost if wrong. Cite it from each part's provenance. The same entry could also cover the two GND-source readings (Q_MSWD from power.md:156, Q_VDIS from power.md:162) and C_PEN's GND end (power.md:85), which are defensible readings of formulas rather than stated connections.

#### Minor (Nice to Have)

1. prail.ts:595-596, :631, :652-655 and h7-pedal-prail.test.ts:1446-1454 cite `circuits/h7-platform/module/power.ts:17` and `:19` as the source for two things: the bootstrap order (BST, R_BST, C_BST, SW) and C_SS's GND end.
   - The brief says plainly that module/power.ts "shows the module's transcription, not a source".
   - The source that file itself cites is pedals SCHEMATIC-CHECKLIST.md:110 @5b926d0 (and VERIFICATION.md:739 @5b926d0, module/power.ts:14-19).
   - Fix: cite that source directly. A transcription-of-a-transcription chain breaks if the module file is edited.
2. ldo-vmid.ts:413 gives R_5VA no MPN, although chk:138 names v1's part (0805W8F0000T5E). A schematic needs none (G245), so this is consistent, but parts with MPNs elsewhere in the block do carry them. Cosmetic.
3. The data-sheet-derived GND ends (C_NR, C_FF, C_PFS, C_PFCT) are cited in provenance only, not in a test-checked line, because the PDFs are not in the repository. The report flags this as concern 7. Recording the fetched quotes in a decisions.md entry would make them checkable by the same line-quote test.

### Assessment

**Task quality:** Needs fixes

**Reasoning:** Of the 24 parts I checked across all five blocks, every one matches its cited line on disk. The test harness checks each citation's text, and the U_VMID unit wiring and the group net tests are as the brief asks. The one gap is on the ruling channel: four connection choices the sources leave open (R_VDIS order, U_PRAIL's "copied" scope, U_PFINV's gate assignment, U_LDO pin 3) are justified only in module comments, not in a recorded controller ruling.
