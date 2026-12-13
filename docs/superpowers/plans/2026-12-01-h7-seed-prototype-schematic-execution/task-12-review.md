Task 12 review: bring-up notes and the plan's execution record
================================================================

Reviewed commit 080b73d8 on 8567b7f7. Files: `docs/h7-seed-prototype/bring-up.md` (496 lines),
`docs/superpowers/plans/2026-12-01-h7-seed-prototype-schematic-execution/README.md` (96 lines), and the copied
workspace files.

Verdicts
--------

- **Spec compliance: PASS.** Every item the brief lists is present; the USB operating rule matches spec lines
  278-282 word for word; all sixteen carried items are present or departed from with a source.
- **Task quality: CHANGES NEEDED.** One Important finding (the over-voltage instruction in section 1 names the
  board's 26 V limit as the rule while a Seed fitted is limited to 17 V and a Seed bench to 9-12 V), plus minors.

Findings: Critical 0, Important 1, Minor 8.

What was checked, and how
-------------------------

- **Commit contents.** `git diff --name-only 8567b7f7 080b73d8`: outside the execution directory only
  `docs/h7-seed-prototype/bring-up.md` changed; the 55 files are bring-up.md, README.md and copies of workspace
  files (`plan-path`, `progress.md`, `constraints.md`, briefs, reports, reviews, re-reviews, `task-12-carried.md`).
  No `*.diff` file was copied (grep for `\.diff$` empty).
- **USB rule.** bring-up.md:234-237 against spec lines 277-282: identical text, "the panel USB-C data links are
  open ... has set pins 36/37 up as the USB device". ST-Link as the expected load path (spec :229-237, quoted),
  the Seed's USB from the underside (spec :242-250, quoted), both present.
- **Re-derived by running the model** (scratch script `t12-derive.ts`, which imports the model's own functions):
  - designators: all 58 references in the doc (RV1-RV10, SW1-SW6, R83/86/89/92/95/98, J1-J11, J17-J20, U1, U2,
    U3, U5, U10, U12, U18, U19, C5, C46, Q1, Q3, Q4, Q5, D1, D2, R1-R4, R120) map to the component the doc says
    (e.g. U12 `sai_iso_u_iso_m`, C46 `sai_iso_c_iso_m`, Q5 `io_q_midi`, R120 `io_r_txs`, U3 `power_u_vmid`);
  - shunt positions: `SELECTOR_PIN` (population.ts:97) seed 1, centre 2, codec 3, so Seed default 1-2 and board
    codec 2-3 as the table says; `MANIFEST.usbLinks` "off" in both (manifest.ts:60); J8-J11 are the four selectors,
    J20 `io_usb_links`;
  - power-down pop: `powerDownStepV` 5.368 / 4.606 / 3.578 V at 12.6 / 10.81 / 8.396 V, matching 5.37 / 4.61 / 3.58;
  - MIDI loop current: `midiLoopCurrentMin` 4.68 mA, `midiLoopCurrentMax` 7.96 mA; `midiTxSeries` clamp 3.64 mA,
    TX-low node 0.562 V, VIL 0.908 V, VIH 2.42 V;
  - overdrive: Rev5 4.98 mA, Rev7 5.32 mA against 10 mA;
  - coil: 2.85 V at 25 C against 2.4 V; hot 2.80 V against 2.978 V; flyback 18.05 V against 18.5 V;
  - level checks over 101 trims: input Rev5 reach and pin safety pass, board pass, Rev7 reach pass and pin safety
    open with the -0.657 V detail; output Rev5, Rev7, board reach pass;
  - trimmer targets and travel: input gain -(15k + t·10k)/22k = 0.682-1.136 (audio-in.ts:96, nodal.ts:124-125),
    jack-to-pin 0.2748-0.4580 (0.403 divider/follower × gain), Rev5 target 2.828/7.63 = 0.3707; output gain
    -(36k + t·20k)/20k = 1.80-2.80, jack 5.01-7.79 Vp-p against 7.59 (CR-SEED-AUDIO-OUT table);
  - trimmer minimum: the trimmer is wired ccw on the feedback node, wiper and cw on the sense node (audio-in.ts:96,
    audio-out.ts:102), and trim 0 is zero resistance ccw-to-wiper (nodal.ts:124), so "minimum between pins 1 and 2"
    is minimum gain, as section 4.3 says;
  - adapter: 9.27 V VA_PROTO / 9.87 V adapter and 1.04 dB from CR-SEED-VA-PROTO (decisions.md:~600);
  - pin safety bound in 9.3 step 5: `pinSafety` (levels.ts:230-250) is bias ± (src/2) × gain × beyond, which is
    the doc's formula; `pinAbsMax` for Rev7 is -0.3 V to VCC + 0.3 V (levels.ts:149-152, SLAS533B p. 2).
- **Carried items** against decisions.md and the ledger: all sixteen present (index, bring-up.md:479-496). The
  implementer's three departures are right against the sources:
  - item 8: progress.md:126 says "~70 °C coil temperature"; CR-SEED-BYPASS states the 85 C coil figure; power.md:448
    says the 85 C coil is 70 C ambient plus self-heating. "70 C ambient" in the carried list is the 85 C coil, not
    the start of the shortfall. A linear check (margin +0.45 V at 25 C, -0.18 V at 85 C) crosses at about 68 C coil,
    consistent with the ledger's figure;
  - item 9: CR-SEED-VA-PROTO bring-up item 2 is VA_PROTO, and Task 7's in-loop R_S item is minor b of
    task-7-rereview-1.md:20,24 (3.6 MHz at 20 pF), not in decisions.md; section 6.3 covers both and VMID_PROTO;
  - item 13: `midiLoopCurrentMin` exists (panel-io-figures.ts:48), CR-SEED-MIDI "The loop's least current is 4.68 mA".
- **Rev7 safety.** Section 9.3 starts every Seed-side trimmer at minimum, takes the DC-resistance reading first,
  uses a small test level, cites the -0.3 V / VCC + 0.3 V absolute maximum, approaches from below and never to the
  trimmer's end (CR-SEED-REV7-PROVISIONAL "Until then"). Section 9 also restates "never drive the input past full
  scale with a Seed fitted" (CR-SEED-SEED-OVERDRIVE). Nothing in it asks for an unsafe step on the Seed's audio pins.
- **Builder voice.** Each check has Do / Expect (or Why / Do / Expect). Where no figure is published the doc says
  so and asks for a recorded reading (5.2, 6.1, 7.1).
- **README.** States "This is not findings. Do not cite it as evidence" and that decisions.md binds (README.md:3-10,
  :93-96). Every task's commit range matches progress.md:54, 65, 71, 84, 92, 104, 112, 121, 132, 142, 150, 154, 178,
  and every hash exists in `git log` with a matching subject (2a978af9 "Task 4b inserted", 60840b49 "Task 10b
  inserted").
- **Words and bytes.** Forbidden drawing words: only "good" inside the owner's verbatim quote about the USB port
  (bring-up.md:223) and "clean" as a review outcome in README.md (not about a drawing). No "production-ready", no
  temporal schedule, no he/she for the owner, no `@`, no control bytes (`grep -P` count 0 in both files).
- **Checks.** `bun run typecheck` clean. verify.sh: 17 PASS. `bun test`: 3902 pass, 1 fail across 344 files; the one failure is
  "every mkdtemp site under tests/ either removes its own directory or registers it", the allowed pre-existing
  `tests/stripboard/temp-scratch.test.ts` failure (progress.md:45).

Findings
--------

### Important

**I1. Section 1 gives the board's 26 V limit as the over-voltage rule; with a Seed fitted the limit is 17 V, and a
Seed bench runs on 9-12 V.** bring-up.md:51-52: *"**Do not exceed 26 V in.** VA_PROTO is held at or under 12.6 V
for any input up to the LM2940's 26 V; above that the board is not protected, and the Seed's own limit is 17 V in
any case."* D1 passes the adapter straight to the Seed's VIN, pin 39 (CR-SEED-POWER-ENTRY), so an adapter between
17 V and 26 V damages a fitted Seed while obeying the bolded instruction. The contract's S-1 says *"Seed benches run
on 9–12 V supplies only (O-15)"* (`circuits/h7-platform/module-interface.json:355`), and the spec's decision table
repeats it (spec line 101). The 17 V clause is in the sentence, but after the headline, which is the part a
non-engineer builder acts on. The source (CR-SEED-VA-PROTO "The bound") is about what protects the op-amps, not
what the builder may plug in. **Fix:** lead with the rule the builder follows, a 9-12 V adapter (S-1) and never
above 17 V with a Seed fitted, and keep 26 V as the limit for the board's own parts with no Seed.

### Minor

**M1. The Rev7 pin-safety figure, -0.66 V, is the first failing corner rather than the worst one** (bring-up.md:342-344).
`pinSafety` reports the first failing corner (headerToCodecGain at its 0.891 low bound). The other failing corner,
the same 0.90 V bias with the gain at its 1.122 high bound, swings to 0.90 - 3.815 × 0.4580 × 1.122 = about
-1.06 V. bring-up.md copies its figure correctly from CR-SEED-AUDIO-IN's table and the check's detail. So the
defect is upstream, in how the check reports, and the calibration procedure does not depend on the number. Say
"to -0.66 V or lower", or have the controller make the check report the worst corner.

**M2. Section 4.3's "so no first signal can overdrive a codec input pin" claims more than holds for a Rev7 at full
scale** (bring-up.md:134-135). At minimum trim, the worst Rev7 corner (bias 0.90 V, gain 1.122) at 7.63 Vp-p gives
0.90 - 3.815 × 0.2748 × 1.122 = -0.276 V at nominal parts, 0.024 V inside -0.3 V. R_LF and R_LIN at 1 % and the
PT6's 0.5 % residual move it to about -0.30 V. The procedure is safe anyway, because 9.3 uses a small test level
and section 9 forbids driving past full scale. The sentence should say the minimum keeps a small first signal
safe, not any first signal.

**M3. bring-up.md cites the execution record as a source, while README.md:3 says "Do not cite it as evidence."**
bring-up.md:217 cites task-7-rereview-1.md for the 3.6 MHz pole, and :280-281 cites progress.md for the about
70 C coil figure. Neither figure is in decisions.md, which is the implementer's own concern 2. The two files from
this task contradict each other on what may be cited. **Settle by** the controller adding the 70 C coil figure
to CR-SEED-BYPASS and the R_S stability item to CR-SEED-SEED-OVERDRIVE (or CR-SEED-AUDIO-IN), then pointing
bring-up.md there.

**M4. The hot-relay paragraph gives only coil temperatures, which a builder cannot measure** (bring-up.md:278-282).
power.md:448 gives the ambient for the 85 C coil: *"The 85 °C is the coil's temperature, 70 °C ambient plus
self-heating"*. Citing that gives the builder an ambient figure to act on. The ambient for the 70 C coil, where the
shortfall starts, is not in any source, so do not invent one.

**M5. "About 1 dB short" and the 9.87 V adapter threshold are the level stage's figures. The output follower Task 8
added is the tighter stage** (bring-up.md:43-46). CR-SEED-AUDIO-OUT "Headroom" gives the follower 6.64 Vp-p
against the level stage's 6.81 at a 9 V adapter, *"about 1.2 dB short"*. So the adapter that gives the full
output is somewhat above 9.87 V. A rough re-derivation puts it near 9.9 V, and no source computes it. The 12 V
recommendation is unaffected. Say "about 1-1.2 dB", and say that the 9.87 V figure is the level stage's.

**M6. R-50 / EC-SEED-BENCH is not addressed.** It limits a Seed bench to 9 V *"until bring-up measures a Seed's VIN
current"* (`docs/h7-platform/power.md` EC-SEED-BENCH; module-interface.json:141). Section 1 recommends 12 V with
a Seed fitted, and the Seed VIN measurement comes later, in section 7.1. EC-SEED-BENCH's stated mechanism is
Q_MSW's switch-on, which this board does not carry (D1 is a plain Schottky), so the rule probably does not apply.
No CR-SEED ruling says so, though (grep for R-50, EC-SEED-BENCH and O-15 in decisions.md and the spec: no hits).
**Settle by** a controller ruling that it does not apply here, or by ordering 7.1 on 9 V before moving to 12 V.

**M7. README.md:75-76 sorts the tasks without a fix round inconsistently.** It reads: *"Tasks 6, 10 and 10b were
clean at first review. Tasks 2, 3 and 6 had no fix round."* In the ledger, tasks 2, 3, 6, 10 and 10b were each
clean at first review with no fix round (progress.md:65, 71, 112, 150, 154). One sentence listing all five would
match the ledger.

**M8. The TN0702 diode test can mislead if the gate holds charge** (bring-up.md:127-130). After handling, a charged
gate can leave the channel on, so drain and source conduct both ways and the part reads as wrongly pinned.
Touching all three leads together before measuring removes that. This is advice, not a sourced figure; it is
optional.

Notes, not findings
-------------------

- The implementer's concern 1 is accepted: the model holds no trimmer position. The doc gives each trimmer's target
  ratio or level and its travel range instead, and that is the right reading of "from the model".
- The copied figures are not bound by a test (concern 5), and bring-up.md:10-12 says the source wins. The
  `USB_NOTES` quotes match the constant today (io.ts:76-81, checked by eye and by the implementer's script).
