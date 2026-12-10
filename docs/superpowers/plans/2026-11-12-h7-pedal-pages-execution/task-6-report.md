Task 6 report: the pedal's power group (entry, pf, modsw, prail, ldo_vmid)

Status: DONE_WITH_CONCERNS (concerns below; nothing left unmodelled in the group).

The run was cut off once by an API error, after the entry and pf commits. It resumed from the files on disk, as the coordinator directed.

Commits (branch feature/digital-pedal-platform, each pushed):
- 75c7d08 h7 pedal: the power entry block (entry)
- 68fc160 h7 pedal: the power-fail block (pf)
- 168bd32 h7 pedal: the module load switch block (modsw)
- 8296dee h7 pedal: the digital rail block (prail)
- 2511ae1 h7 pedal: the analog supply block (ldo_vmid) and the power group's net checks

Files
- Created: circuits/h7-platform/pedal/{entry,pf,modsw,prail,ldo-vmid}.ts; tests/circuits/h7-pedal-{entry,pf,modsw,prail,ldo-vmid}.test.ts; tests/circuits/h7-pedal-expect.ts. This is the shared check. Each expectation is written from the sources: kind, value, the net on every pin, MPN and symbol where given, and cites. Each cite is a path:line plus text that the line must contain. The block must hold exactly the expected parts.
- Modified: pedal/build.ts, adding diode() and dualOpamp(); PEDAL_PIN_NUMBERS gains resistor, capacitor and inductor (1/2) and diode (cathode 1, anode 2, CR-PEDAL-KINDS). Also pedal-board.ts, tests/circuits/h7-pedal.test.ts, tests/circuits/h7-module-checks.ts (plus its two module callers), docs/h7-platform/decisions.md (CR-PEDAL-NETS) and docs/h7-platform/open-items.md (PEDAL-POWER-PARTS-TO-MODEL).
- Deviation from the brief's file list: the per-block tests are in five new test files, not in h7-pedal.test.ts. This keeps each file under 500 lines and lets each block's commit be green on its own. h7-pedal.test.ts carries the board and group tests.

Parts by block (citations as in each part's provenance and its test expectation)

entry (B1). Ports: VIN, VIN_A, VIN_MSW, GND.
- J_DC, Connector:Barrel_Jack: 1 GND, 2 VIN. CR-PEDAL-DC-JACK; chk:117.
- FB_IN, BLM31KN601SN1L: VIN to VIN_FB. CR-PEDAL-FB-IN; parts:58.
- C_SCH 100 nF on VIN, C_PROTHF 100 nF on VIN_A, both CL21B104KBCNNNC. parts:82; CR-PEDAL-FB-IN.
- D_AIN VIN_FB to VIN_A, D_MIN VIN_FB to VIN_MSW, both PMEG4030ER,115. power:26-27, :147; parts:55.
- C_BULK, C_BULK2-4: 100 uF EEE-FK1V101P, + on VIN_A. power:29, :113.
- C_PROT 10 uF CL31B106KBHNNNE. power:114.
- R_VBLD 10.0 k from VIN to GND, 1206W4F1002T5E. power:121; parts:73.
- TP on VIN, VIN_A and GND. CR-PEDAL-TEST-PADS. The one GND pad sits with the power pads.

pf (B2). Ports: VIN, 5V_A, PF_TRIP, PF_ON, GND.
- U_PF TPS3808G01DBVR: RESET to PF_OK, MR and VDD on 5V_A, CT, SENSE. power:121, :142.
- R_PFT1 13.0 k from VIN to PF_CLAMP, R_PFT2 174 k from PF_CLAMP to SENSE, R_PFB 10.0 k to GND (all 0.1 %, MPNs from parts:67-69). D_PFCL (BAS116H) from GND to PF_CLAMP. power:121.
- C_PFS 1 nF from SENSE to GND, C_PF 100 nF at VDD, C_PFCT 47 nF from CT to GND. power:121, :149; parts:70-72.
- R_PFPU 100 k from PF_OK to 5V_A. bypass:184.
- U_PFINV SN74LVC2G14DBVR on 5V_A: gate 1 (1A pin 1, 1Y pin 6) turns PF_OK into PF_TRIP; gate 2 (2A pin 3, 2Y pin 4) turns PF_TRIP into PF_ON. C_PFINV 100 nF GRM188R71H104KA93D. bypass:185; parts:60, :104.
- R_PFTPD and R_PFONPD, 100 k pull-downs to GND. bypass:186; parts:74.

modsw (B3). Ports: VIN_MSW, VIN_MOD, PF_ON, PF_TRIP, GND.
- Q_MSW AOD4185 (1 G, 2 D, 3 S): source VIN_MSW, drain VIN_MOD. power:147-148; CR-PEDAL-NETS.
- R_MSWT 15.0 k from source to gate; R_MSWB 4.30 k from gate to Q_MSWD's drain.
- Q_MSWD AO3400A: gate PF_ON, source GND (see Concerns). power:147, :156.
- Soft start: C_SS 2.2 uF from the drain to X, D_SS from X to the gate, R_SSR 15.0 k from the source to X. power:148.
- Gate hold: C_GS 220 nF from the source to D_GS's anode, D_GS's cathode on the gate, R_GSB 470 k across C_GS. power:151.
- Q_VDIS AO3400A (gate PF_TRIP, source GND) with R_VDIS 10.0 ohm CRCW201010R0FKEFHP on VIN_MOD. power:150, :162.
- TP on VIN_MOD.

prail (B4). Ports: VIN_MOD, 3V3_P, PF_ON, PF_TRIP, GND.
- U_PRAIL TPS62933FDRLR: RT pin 1 NC. power:437; chk:124.
- C_PIN1 and C_PIN2 10 uF CL31B106KBHNNNE, C_PINHF 100 nF CL21B104KBCNNNC. power:272; parts:57, :82.
- L 4.7 uH 74439346047. power:376; parts:88.
- 3 x 22 uF CL31A226KAHNNNE plus 100 nF on 3V3_P. power:377.
- Feedback 32.4 k / 10.0 k. power:378.
- C_SS 33 nF CL10B333KB8NNNC from SS to GND. power:379; parts:90.
- R_BST 0 ohm and C_BST 100 nF in series, BST to SW. power:380. The order is the module's transcription, module/power.ts:17.
- EN network: R_PEN 150 k from PF_ON, R_PENPD 1.00 M, C_PEN 2 x 4.7 uF CL31B475KBHNNNE. Q_PEN 2N7002 (gate PF_TRIP, source GND) with its drain through R_PENS 180 ohm to EN. power:85; parts:78-81, :85.
- What "copied" was read to cover: the buck's own network, as the module's power.md section 5.2 gives it. It does not cover the module's input filter (L_FILT, C_BIN, damping), which power:30 calls the module's own input network. U_PRAIL's input is stated separately at power:272.

ldo_vmid (B5). Ports: VIN_A, 5V_A, 5V_A_CODEC, VMID_L, VMID_R, GND.
- U_LDO TPS7A4901DGNR. chk:129 (PWR-08):
  - IN (8) and EN (5) on VIN_A; OUT (1) is 5V_A;
  - pin 7 DNC is NC;
  - pin 3 is NC, left open: the source allows "open or GND";
  - GND (4) and the PowerPAD (9) are on GND.
- R_LDOT 32.4 k and R_LDOB 10.0 k. power:474.
- C_LIN 10 uF CL31B106KBHNNNE, C_LOUT 10 uF CL31B106KOHNNNE, C_NR 10 nF from NR/SS to GND, C_FF 10 nF from 5V_A to FB (both CL21B103KBANNNC). power:474; parts:57, :83-84.
- R_5VA 0 ohm from 5V_A to 5V_A_CODEC. power:489; chk:138.
- VMID divider: 2 x 100 k from VIN_A to GND, C_VMID 10 uF CL31B106KBHNNNE at the node. chk:130; analog:148.
- R_VMID_IN_L and R_VMID_IN_R, 10.0 k. chk:131.
- U_VMID OPA1688IDR, one whole dual. Unit A: in+ VMID_IN_L, in- and out on VMID_L. Unit B: the same on VMID_R. V+ on VIN_A, V- on GND (chk:131-132; power:33). Numbered through its own symbolPins (A out 1, B out 7). The test checks the unit wiring and the symbolPins.
- V+ decoupling 100 nF + 10 uF CL31B106KBHNNNE. chk:132; parts:57.
- TP on 5V_A.

Designators follow the module and carrier convention: sequential numbers per letter, in block order after J1/J2.
- entry: J3, FB1, C1-C7, D1-D2, R1, TP1-TP3.
- pf: U1-U2, R2-R7, D3, C8-C11.
- modsw: Q1-Q3, R8-R12, C12-C13, D4-D5, TP4.
- prail: U3, L1, C14-C24, R13-R18, Q4.
- ldo_vmid: U4-U5, R19-R25, C25-C31, TP5.
- The board has 80 components.

Data sheets fetched (2026-11-13, curl from ti.com, read as text with pdftotext)
- TI SBVS050N (rev. August 2026), https://www.ti.com/lit/ds/symlink/tps3808.pdf.
  - p. 10 section 7.3: "connecting a capacitor between CT and GND allows the designer to select any reset delay period". This gives C_PFCT's GND end.
  - Section 7.3.1: "a from 1nF to 10nF bypass capacitor on the SENSE input" (Figure 7-1, p. 11). This gives C_PFS's GND end.
  - p. 15 section 8.3: "Place a 0.1-uF ceramic capacitor near the VDD pin".
- TI SBVS121E (rev. May 2015), https://www.ti.com/lit/ds/symlink/tps7a49.pdf.
  - p. 4 Pin Functions, NR/SS: "Connecting an external capacitor to this pin bypasses noise generated by the internal band gap". This gives C_NR's GND end.
  - p. 6 note 4: "CFF refers to a feed-forward capacitor connected to the FB and OUT pins". This places C_FF.

Left out of the group: nothing. Every B1-B5 part the inventory lists is modelled. Two parts are outside the model by Task 3's rulings: the chassis pad (CR-PEDAL-CHASSIS-PAD) and tp_3v3_d. tp_3v3_d is not on a power-group net; it goes with the 3V3_D blocks in Task 8.

SHARED_NETS
- No list was wrong against the sources.
- Tested (h7-pedal.test.ts): VIN_A, VIN_MOD, 5V_A and 3V3_P carry exactly the inventory's section 1.2 lists, with Task 5's recorded 5V_A narrowing. Every shared net reaches exactly its listed blocks that are built and no others, checked over the whole board.
- Over the built blocks, this confirms the lists for VIN, VIN_A, VIN_MSW, VIN_MOD, 5V_A, 5V_A_CODEC, 3V3_P, PF_TRIP, PF_ON, VMID_L/R and GND.
- New board state: AWAITING_NETS in pedal-board.ts. 5V_A_CODEC reaches only R_5VA until Task 8's codec_sup and codec land, and validation refuses a one-pin net unless it is a port. So it is declared a board port as a construction state; VIN_MSW held this state for one commit, until modsw landed.
- The board test refuses an entry that reaches more than one pin, or whose listed blocks are all built. This is recorded as a new bullet in CR-PEDAL-NETS ("Nets awaiting their other block"). VIN_MOD was removed from SOCKET_ONLY_NETS.

Open items
- PEDAL-POWER-PARTS-TO-MODEL is narrowed. It now names what Task 6 modelled and lists what is still to model: Q_PFG, Q_PFR, R_CRST, the MIDI OUT parts, R_TXPU, the LED parts, coil/Zener, R_FSW and the I2C pull-ups.
- It states that no rating is re-derived for any part, modelled or not. Its status is now "open — power-group parts modelled; the rest not modelled; no rating re-derived". Ratings close only against R-PF-9, and none were checked here.
- No control bytes in either edited document (counted).

Shared test helper changes (tests/circuits/h7-module-checks.ts)
- symbolProblems numbers pins through everyPin, so a multi-unit part's unit pins are keyed A/in+.
- It takes the data sheet names table as a required parameter: the module tests pass the module's, the pedal test the pedal's.
- It compares names with KiCad subscript markup rendered on both sides (CR-PEDAL-PIN-MATCH), so the stock SN74LVC2G14's V_{CC} matches VCC.
- pinsOf reads a symbol's pins unit by unit and merges them. It refused the multi-unit OPA1688xD before.
- The module tests still pass (h7-module, h7-module-blocks).

TDD evidence
- RED, with all five block tests and the board test written and nothing implemented: "Cannot find module '../../circuits/h7-platform/pedal/entry.ts'" (likewise for pf.ts, modsw.ts, prail.ts and ldo-vmid.ts). Result: 0 pass, 6 fail.
- The "power group is built" assertion was held back until the ldo_vmid commit, so each commit stayed green.
- Two failures surfaced during GREEN and were fixed in the shared check, not the models: the V_{CC} name (pf commit) and the multi-unit symbol read (ldo_vmid commit).
- GREEN at each commit:
  - entry: 2/2, board 28/28.
  - pf: 2/2, board 28/28.
  - modsw: 2/2, board 28/28.
  - prail: 2/2, board 28/28.
  - ldo_vmid: 3/3, board 29/29.
  - All h7-pedal* tests: 94 pass, 0 fail.

Checks
- bun run typecheck: clean.
- make -C boards/h7-pedal check: "built and validated, 80 components", pcb-test 29 pass, 0 fail. The no-schematic NOTICE prints as before, because the board declares no sch/netlist yet.
- Port verify.sh (PEDALS_REPO=/Users/orion/work/pedals-work/digital-pedal-platform): 17 PASS, 0 FAIL.
- draughting/pages/verify-root.sh drafted/h7-platform/h7-module: "every check passed".
- Carrier page sha256 c9355a88...61d8f8 unchanged; no file under drafted/ changed.
- Full bun test (run once, after the last commit): 3266 pass, 1 fail, 3267 tests across 300 files. The one failure is the pre-existing tests/stripboard/temp-scratch.test.ts, which flags only "schgen-trial/comparator-controls.test.ts: 1 unnamed site(s)".

Concerns
1. FB_IN's henries. The model's inductor kind requires an inductance and no document gives FB_IN one. It carries its rated impedance at the rating frequency, 600 ohm / (2 pi x 100 MHz) = 0.955 uH, computed in code from FERRITE_IN.beadImpedance (Murata JENF243A_0091C-01 p. 1).
   - Nothing reads the figure, and the page prints the rating (CR-MODULE-BEAD-VALUE).
   - This parallels the module's FB_VDDA, but without a ruling. The controller may want a CR-PEDAL entry for it, or an amendment of CR-MODULE-BEAD-VALUE.
2. Connections read from a computation, not stated. Q_MSWD's source on GND is read from power:156's gate-current formula; Q_VDIS's source on GND from power:162's tau = 10 ohm x 220 uF. R_VDIS on the VIN_MOD side with Q_VDIS's drain on the inner node is a drawn order the documents do not state; the two orders are the same circuit. Each is stated in the block comment.
3. Gate assignment and the NC pin.
   - U_PFINV: "channel A/B" is read as gates 1 and 2. A swap costs nothing to the circuit.
   - U_LDO pin 3 is left open, of the two choices the source allows.
4. "Copied" for U_PRAIL is read as the buck's own network, without the module's input filter (reasoning above). If the controller reads it as including L_FILT and the damping leg, five parts are added to prail.
5. AWAITING_NETS is a new board state, recorded in CR-PEDAL-NETS. Task 8 must remove 5V_A_CODEC when codec_sup and codec land.
6. The shared helper tests/circuits/h7-module-checks.ts changed (see above). The module tests pass.
7. The two data-sheet-derived connections (C_NR to GND, C_FF across FB-OUT) and the TPS3808 ones rest on the fetches above. They are cited in provenance, not in a test-checked line, because the PDFs are not in the repository.
8. Pre-existing failures, not mine: tests/stripboard/temp-scratch.test.ts (as before) and make check at boards/pt2399-core (not run).

---

Fix round 1 (review task-6-review.md: Important 1, the controller's FB_IN ruling, minors 1 and 3; minor 2 left as directed)

Commit: 6c45fef "h7 pedal power group: rulings for the open readings, FB_IN at 3 uH (Task 6 fix round 1)", pushed.

I1. New ruling CR-PEDAL-POWER-READINGS (decisions.md, after CR-PEDAL-NETS). It is labelled "Controller ruling (the owner may override)", with Decides, Costs if wrong, Set by and Carried in. One bullet per open reading, at decisions.md lines 2145-2152:
- R_VDIS on the VIN_MOD side.
- Q_VDIS's source on GND (power.md:162).
- Q_MSWD's source on GND (power.md:156).
- C_PEN's other end on GND (power.md:85). The reviewer suggested adding this one.
- U_PRAIL's "copied" read as the section 5.2 buck network without the module's input filter (power.md:30, :59, :270, :272, :374-380, :437).
- The bootstrap order and C_SS's GND end (minor 1, below).
- U_PFINV channels A/B as gates 1/2 (bypass-relay.md:185).
- U_LDO pin 3 left open (schematic-checklist.md:129; SBVS121E p. 4).

Wiring of the ruling into the code and tests:
- Every module comment that made one of these choices now points at the ruling id: modsw.ts, prail.ts, pf.ts, ldo-vmid.ts.
- The provenance of q_mswd, q_vdis, r_vdis, u_prail, c_pen1/2, c_ss, r_bst, c_bst, u_pfinv and u_ldo cites it.
- Each of those parts' test expectation cites the ruling's line, and the line-quote check reads it. Cites added: modsw 2145-2147; prail 2148-2150; pf 2151; ldo_vmid 2152.

FB_IN, the controller ruling as directed:
- CR-PEDAL-FB-IN gains a bullet (decisions.md:1914), "FB_IN's model inductance is 3 µH". It is the hot-plug grid's upper bound, power.md:295, "an optional ferrite 0–3 µH". The drawn value stays the 600 ohm at 100 MHz rating, per CR-MODULE-BEAD-VALUE. Its Costs if wrong is extended.
- pedal-rulings.ts FB_IN_POSITION carries modelHenries: 3e-6. entry.ts uses it, and the 0.955 uH computation (ferriteHenries) is deleted.
- The entry test expects 3e-6 and cites power.md:295 and decisions.md:1914.

Minor 1:
- prail.ts no longer cites circuits/h7-platform/module/power.ts. The bootstrap order and C_SS's GND end now cite the pinned sources, read at 5b926d0 in /Users/orion/work/pedals-work/digital-pedal-platform before quoting:
  - https://github.com/oletizi/pedals/blob/5b926d0aaf002d3ea111786f6ab9cdb72b8a913e/h7-platform/SCHEMATIC-CHECKLIST.md#L110 ("BST (6) C_BST 100 nF X7R ≥ 16 V (C1591) to SW through a 0 Ω R_BST footprint (C21189); SS/PG (7) C_SS 33 nF to GND").
  - https://github.com/oletizi/pedals/blob/5b926d0aaf002d3ea111786f6ab9cdb72b8a913e/h7-platform/boards/v1/VERIFICATION.md#L739 ("BST → R_BST → C_BST → SW").
- The same quotes sit in CR-PEDAL-POWER-READINGS (decisions.md:2150), so the prail test cites that line in place of module/power.ts:17/:19.
- The URLs are written as #L anchors, not as `file.md:N`, so the provenance check does not resolve them against a same-named local file. On a case-insensitive disk, SCHEMATIC-CHECKLIST.md:110 would falsely resolve to schematic-checklist.md.

Minor 3: new ruling CR-PEDAL-POWER-DATASHEET-ENDS (decisions.md:2157ff). It quotes one line each, with document, revision, page and URL:
- C_PFCT: SBVS050N p. 10 §7.3.
- C_PFS: SBVS050N p. 10 §7.3.1, and Figure 7-1.
- C_NR: SBVS121E p. 4 Pin Functions.
- C_FF: SBVS121E p. 6 note 4.

The provenance of c_pfs, c_pfct, c_nr and c_ff names the ruling. Each test expectation cites the quote's line: 2163-2166.

Line shifts: the FB-IN bullet moved the CR-PEDAL-TEST-PADS and CR-PEDAL-NETS lines down by one. The test cites were renumbered (1948-1952 to 1949-1953, 2126 to 2127), and the line-quote check confirms each one.

Commands and output:
- `bun test tests/circuits/h7-pedal`: 94 pass, 0 fail.
- `bun test tests/circuits/h7-module`: 145 pass, 0 fail.
- `bun run typecheck`: `$ tsc --noEmit`, clean.
- `make -C boards/h7-pedal check`: "ok: .../pedal-board.ts (h7Pedal) built and validated, 80 components"; pcb-test 29 pass, 0 fail.
- `PEDALS_REPO=/Users/orion/work/pedals-work/digital-pedal-platform bash docs/superpowers/plans/2026-11-10-digital-pedal-platform-port-execution/verify.sh`: 17 PASS, 0 FAIL.
- decisions.md control bytes after the edit: 0.
- The full suite was not re-run this round; it was run once after 2511ae1.
