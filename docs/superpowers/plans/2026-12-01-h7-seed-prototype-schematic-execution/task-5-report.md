Task 5 report: power entry and supplies

Status: DONE_WITH_CONCERNS (one finding the owner should see: a 9 V adapter cannot give the output op-amp its full level on guaranteed figures).

Commit: 3d9da59a "h7 Seed prototype: power entry and supplies" (pushed to feature/digital-pedal-platform). No AI attribution.

What was built
- circuits/h7-seed-prototype/blocks/power.ts (99 lines): powerBlock(), ports VIN_9V, VIN_MOD, V_COIL, V_LED, V_MIDI, 3V3_PU, VA_PROTO, VMID_PROTO, GND (GND and VIN_MOD through contractNet()).
  - j_dc PJ-057AH: pad 1 centre pin on GND, pad 2 sleeve on private VIN_JACK (PWR-01 "centre pin GND, sleeve +V"), pad 3 NC.
  - d_mod 1N5819RLG VIN_JACK -> VIN_MOD; d_9v 1N5819RLG VIN_JACK -> VIN_9V (one Schottky per branch, as the full design's D_AIN/D_MIN, power.md:26; separate so VIN_9V's capacitors cannot back-feed VIN_MOD, architecture.md:291 rule 6). c_vin 10 uF + c_vin_hf 100 nF on VIN_9V.
  - u_3v3 R-78E3.3-0.5 on VIN_9V -> private 3V3_PROTO, 100 nF + 10 uF on it, four 0 ohm links (ZOR-25-R-52-0R) to V_COIL, V_LED, V_MIDI, 3V3_PU. No dummy load.
  - u_va LM2940CT-12/NOPB on VIN_9V -> VA_PROTO, c_va_out 100 uF UPJ1V101MPD, r_va_load 2.2 kOhm.
  - VMID_PROTO: 2 x 100 kOhm from VA_PROTO, 10 uF at the node, 10.0 kOhm into u_vmid (TLC2272ACP) unit A follower; unit B follows the same node, drives nothing; 100 nF + 10 uF decoupling (PWR-09..11).
- circuits/h7-seed-prototype/supplies.ts (218 lines): every data-sheet figure with its source (LM2940 SNVS769J, R-78E REV. 9/2025, TLC2272 SLOS190H, 1N5819 1N5817/D Rev. 11, S-1, power.md rows, analog.md swing figures) and the calculations: rail3v3Budget, railVaBudget, schottkyVf (log interpolation, power.md:252's method), vin9vCurrent, vaProtoMax, vaProtoMin, stageHeadroom.
- circuits/h7-seed-prototype/parts.ts: added REGULATOR_VA, VA_OUTPUT_CAPACITOR, BULK_10U, JUMPER_0R, CERAMIC_100N (all in THT_PARTS, so the existing parts test checks MPN, through-hole footprint on disk and ruling heading) and metalFilmResistor(code) (MFR-25FBF52-<code>, refuses a non-RKM code).
- docs/h7-seed-prototype/decisions.md: new section "Supplies (plan Task 5)" with CR-SEED-POWER-ENTRY, CR-SEED-3V3-RAILS, CR-SEED-VA-PROTO, CR-SEED-SUPPLY-PASSIVES; CR-SEED-SUPPLIES marked discharged by CR-SEED-VA-PROTO.

Rulings (all "Controller ruling (the owner may override)")
- CR-SEED-POWER-ENTRY: two diodes (one per branch). The ports force VIN_MOD and VIN_9V apart; with one diode they would be one net. d_mod not budgeted: the Seed's VIN current is unbounded by published data (power.md:74, SEED-VIN-SWITCH-ON).
- CR-SEED-3V3-RAILS: one R-78E rail, four 0 ohm links (bench can lift a link to measure a branch). 100 nF MLCC per RECOM note 4, 10 uF in place of the optional C2. No dummy load for the 2 % (10 mA) minimum load: idle draw is 0, RECOM note 3 says ripple only, no reliability effect, and no load on the rail is analog; test asserts no resistor from any 3.3 V branch to GND.
- CR-SEED-VA-PROTO: LM2940CT-12/NOPB (Digi-Key LM2940CT-12/NOPB-ND 1,933 in stock; Mouser 0). VA_PROTO <= 12.6 V for any input up to the LM2940's 26 V (p. 7 section 6.7 max, 5 mA <= IOUT <= 1 A), 3.4 V under the TLC2272's 16 V. On S-1's 9-12 V adapters it never regulates (passes VIN_9V less <= 0.2 V dropout); it is a clamp in practice. r_va_load 2.2 kOhm is there because the 12.6 V row is stated only for IOUT >= 5 mA and SLOS190H publishes no minimum IDD; it alone gives 5.13 mA at 11.40 V. COUT 100 uF UPJ: impedance <= 0.26 ohm (20 C) / 0.65 ohm (-10 C) at 100 kHz satisfies the 1 ohm ESR ceiling; the 100 mOhm floor is not bounded by the catalog (bring-up checks for oscillation). VMID divider 1 % (not the full design's 0.1 %, which serves codec-bias matching); the headroom figure includes the 1 % spread.
- CR-SEED-SUPPLY-PASSIVES: ECA-1VM100 10 uF 35 V and K104K15X7RF53L2 100 nF (catalog parts); MFR-25FBF52-100K/-10K/-2K2 each confirmed with bun run parts lookup.

Budget figures (computed by the test; quoted as of this run)
- 3.3 V at 3.399 V (3.3 + 3 % typ accuracy, the only RECOM figure): coils 109.9 mA (91 ohm, power.md:441's -10 % and x0.755 cold), LEDs 40 mA, MIDI loop 8.46 mA, Q_MIDI gate pull-up 22.18 mA, six pull-ups 2.06 mA. Normal 182.6 mA, x1.5 = 274 mA < 0.5 A. Faulted (MIDI short) 286.3 mA < 0.5 A. Idle 0 < 10 mA min load. LED/MIDI/gate figures are the full design's, held as allocations Task 9 must keep.
- VA_PROTO at 12.6 V: 4 TLC2272 packages x 3 mA = 12 mA, 6 channels x 1 mA = 6 mA, divider 0.06 mA, r_va_load 5.79 mA: 23.8 mA, x1.5 = 35.8 mA < 1 A. Package count (u_vmid + one dual each for common input, Seed input level, Seed output level) and 1 mA/channel are allocations Tasks 7 and 8 hold.
- d_9v at a 9 V adapter: 136 mA (R-78E at 75 % efficiency, the lowest listed, plus VA branch plus LM2940 15 mA quiescent), x1.5 inside 1.0 A; vF 0.375 V.

VA_PROTO headroom (SLOS190H guaranteed rows: VDD+ - 0.75 V at -1 mA, VDD- + 0.15 V at 500 uA, input <= VDD+ - 1.5 V; VMID with 1 % spread and 1.5 mV offset)
- Output op-amp must swing 7.677 Vp-p (analog.md:94/:203, for 7.59 Vp-p into 10 kOhm after R_S).
  - 9 V adapter: VA_PROTO min 8.43 V, guaranteed 6.84 Vp-p: 0.98 dB SHORT.
  - 9 V - 5 %: 7.97 V, 6.39 Vp-p: short.
  - 12 V - 5 %: 10.84 V, 9.23 Vp-p: passes.
  - Output full scale needs VA_PROTO >= 9.27 V, i.e. an adapter >= 9.84 V.
- Input: with the full design's 0.40000 divider before the follower (analog.md:170) the follower sees 3.05 Vp-p and passes at 9 V. If Task 7 drops the divider and the follower takes 7.63 Vp-p, it needs VA_PROTO >= 10.74 V (adapter >= 11.30 V) because of the 1.5 V input limit.
- Stated plainly in decisions.md: a 9 V adapter cannot give the output stage full level on guaranteed figures; a 12 V adapter (S-1's top) gives every stage full level. Which adapter is the owner's.

Tests (tests/circuits/h7-seed-prototype-power.test.ts, 17 tests)
- ports; diode in series between J_DC and VIN_MOD (exact net membership: VIN_MOD = only d_mod.cathode; jack +V = j_dc.2 and the two anodes); 3.3 V rails from u_3v3 on VIN_9V through one 0 ohm link each, no 3V3_D net; no dummy load; u_va/r_va_load/c_va_out wiring and COUT >= 22 uF; VMID follower and divider; every component through-hole on disk, has an MPN and a source.
- 3.3 V: normal x1.5 < 0.5 A; faulted < 0.5 A; idle < 2 % min load.
- VA: budget x1.5 < 1 A; r_va_load alone >= 5 mA; vaProtoMax 12.6 < 16 V, LM2940 26 V > 12.6 V adapter, 1N5819 40 V > 26 V; d_9v x1.5 < 1 A.
- Headroom: 12 V - 5 % passes output and follower; 9 V and 9 V - 5 % do NOT give 7.677 Vp-p (asserted as recorded finding); 9 V - 5 % gives the divided follower its 3.05 Vp-p.

TDD
- RED: bun test tests/circuits/h7-seed-prototype-power.test.ts -> 0 pass, 1 fail, 1 error: "Cannot find module '../../circuits/h7-seed-prototype/blocks/power.ts'".
- GREEN: 17 pass, 0 fail, 132 expect() calls. The four h7-seed-prototype test files together: 106 pass, 0 fail.

Full-suite result
- bun run typecheck: clean.
- bun test: 3610 pass, 2 fail. (1) tests/stripboard/temp-scratch.test.ts "every mkdtemp site ...": the pre-existing failure, also in my baseline run before the change (baseline 3584 pass, 1 fail). (2) tests/draught/draw.test.ts "a lock disagreement on a tool the drawing path does not use ..." timed out at 60.4 s under full-suite load; re-run alone it passes (15 pass, 0 fail, 17.5 s). It touches nothing this task changed; I read it as load-dependent, not a regression, but it was not in the baseline run.
- verify.sh: 17 PASS.

Files
- /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-prototype/blocks/power.ts (new)
- /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-prototype/supplies.ts (new)
- /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-prototype/parts.ts
- /Users/orion/work/audio-circuits-work/digital-pedal-platform/tests/circuits/h7-seed-prototype-power.test.ts (new)
- /Users/orion/work/audio-circuits-work/digital-pedal-platform/docs/h7-seed-prototype/decisions.md

Data sheets read (2026-12-01, pdftotext and page renders; downloads under the scratchpad dl-* directories, untracked)
- TI SNVS769J (LM2940) https://www.ti.com/lit/ds/symlink/lm2940-n.pdf pp. 3-8, 13-16 incl. Fig. 1, 5, 27.
- RECOM R-78E-0.5 REV. 9/2025 pp. I-1 to I-4.
- TI SLOS190H (TLC2272) pp. 5-8, 24.
- onsemi 1N5817/D Rev. 11 p. 2.
- Nichicon CAT.8100M UPJ https://www.nichicon.co.jp/english/series_items/catalog_pdf/e-upj.pdf p. 6.
- Yageo ZOR data sheet V.2 (1 Apr 2024) https://www.yageogroup.com/content/Resource%20Library/Datasheet/YAGEO-ZOR_DATASHEET.pdf p. 3.

Concerns
1. The 9 V finding above: 9 V adapters give the output op-amp 6.84 Vp-p guaranteed vs 7.677 needed. Needs an owner choice of bench adapter (12 V works; S-1 allows it).
2. Task 7 must keep the full design's 0.4 input divider ahead of the follower, or the input side also needs >= 11.3 V adapter.
3. Allocations other tasks must hold: Task 9 LED <= 20 mA each, MIDI loop 8.46 mA, Q_MIDI gate pull-up 22.18 mA (its own R_MGP value); Tasks 7/8 at most three more TLC2272 duals on VA_PROTO and <= 1 mA per channel (the output stage's load, including feedback, should stay <= 500 uA sink for the VOM- row used); 3.3 V capacitance <= 220 uF total (10.1 uF used here).
4. LM2940 COUT ESR floor (100 mOhm) not bounded by the Nichicon catalog: bring-up should check VA_PROTO for oscillation.
5. d_mod / Seed VIN current not budgeted (no published figure). Task 6's fitted codec supply adds to d_9v's branch.
6. Diode vF uses 25 C maxima with no cold allowance (the full design added 1.07 mV/K x 45 K).
7. No test pads in this block (the full design has them); left for Task 10 if wanted.
8. The draw.test.ts timeout seen once under full-suite load (see above).

---

Fix round 1 (review task-5-review.md). Commit 6e351f72 "h7 Seed prototype: power supplies, fix round 1", pushed.

Changes
1. LM2940 quiescent current in dropout (Important 1). supplies.ts: `quiescentMaxA` (15 mA) is replaced by `dropoutQuiescentAllowanceA` = 50 mA. Its source and doc comment say it is NOT a guaranteed figure. The 15 mA row holds only for VOUT + 2 V <= VIN, and SNVS769J p. 1 and p. 13 section 7.1 say quiescent current is higher in dropout, with no maximum published.
   - The allowance is read from p. 9 Fig. 5 (typical; 5 V part, TJ 25 C), re-rendered at 300 dpi. The 500 mA trace's dropout peak is about 48 mA at VIN about 6 V, rounded up to 50 mA.
   - My reading of the figure: the "100 mA" arrow lands on the lowest trace, which peaks at about 12 mA. The review read 40-50 mA at 100 mA. I carried the larger trace, because the curve is typical, is drawn for another output voltage, and its labels were read two ways. decisions.md says all of this.
   - decisions.md no longer calls 15 mA a maximum for this use. The part bullet now limits the 15 mA to VOUT + 2 V <= VIN, and a new bullet in CR-SEED-VA-PROTO records the unguaranteed dropout figure and the allowance.
   - A new "Bring-up items for Task 12" list in CR-SEED-VA-PROTO covers: (1) LM2940 quiescent current in dropout, which settles the allowance; (2) VA_PROTO oscillation (the ESR floor); (3) the Seed's VIN current through d_mod; (4) 3.3 V ripple at light load.
2. Five TLC2272 duals (controller ruling). `VA_ALLOCATION.opampPackages` is now 5: u_vmid plus the common input, Seed input level, Seed output level and common output stages. `signalChannels` is now 8. decisions.md restates the allocations as a list for Tasks 7 and 8.
3. The <= 500 uA sink per output stage is now `VA_ALLOCATION.outputSinkA` and a bullet in decisions.md. It gives the jack load (0.42 mA, analog.md:94) and the roughly 80 uA left for a feedback network. A new test checks the jack load against it.
4. vaProtoMax(): a new `vaProtoTrackingMax()` returns ADAPTER.maxV x (1 + tolerance) = 12 V x 1.05 = 12.6 V.
   - It credits no diode drop and no dropout, because 1N5817/D and SNVS769J publish only maxima, and subtracting a maximum drop would understate a maximum voltage. This is a deviation from "less the diode drop", and the reason is stated in the code and in decisions.md.
   - `vaProtoMax()` returns max(tracking, 12.6 V regulating).
   - The test asserts each case < 16 V, that vaProtoMax >= each case, and that vaProtoMax < 16 V.
   - decisions.md's "under 12 V" now gives both computed cases (12.6 V each), and "VIN_9V is below 12 V" now reads "its 12 V row needs 13.6 V in (p. 7)".

Re-derived figures (bun on supplies.ts)
- d_9v at a 9 V adapter: 176.6 mA (was 136.3). x1.5 = 265 mA < 1.0 A. vF 0.404 V (was 0.375).
- d_9v at 9 V - 5 %: 182.0 mA, x1.5 = 273 mA.
- VA_PROTO minimum / guaranteed output swing:
  - 9 V: 8.40 V / 6.81 Vp-p, 1.04 dB short of 7.677.
  - 9 V - 5 %: 7.94 V / 6.36 Vp-p.
  - 12 V - 5 %: 10.81 V / 9.20 Vp-p, passes. The follower gets 7.70 Vp-p there.
- Adapter needed: 9.87 V for output full scale (was 9.84). 11.33 V if the follower takes 7.63 Vp-p undivided (was 11.30).
- VA_PROTO budget at 12.6 V: 15 + 8 + 0.06 + 5.79 = 28.8 mA, x1.5 = 43.3 mA < 1 A.
- vaProtoMax: 12.6 V (tracking 12.6, regulating 12.6) < 16 V.
- The 3.3 V budget is unchanged: 182.6 mA normal, x1.5 = 274 mA.

Covering tests (tests/circuits/h7-seed-prototype-power.test.ts)
- "its worst-case output is under the TLC2272's 16 V ...": now computes both cases.
- New: "the allocation counts five TLC2272 duals, and the 500 uA output-sink allocation covers the jack load".
- The d_9v x1.5 test and the 9 V / 12 V headroom tests now run on the new allowance.

Command and output
- `bun test tests/circuits/h7-seed-prototype-power.test.ts tests/circuits/h7-seed-prototype-parts.test.ts`: 89 pass, 0 fail, 333 expect() calls. The power file alone: 18 pass, 0 fail.
- `bun run typecheck`: clean.
- decisions.md: 0 control bytes.

Concerns after fix
- The 9 V finding stands, slightly worse: 6.81 Vp-p against 7.677. The owner should choose the adapter; a 12 V one works.
- The dropout ground current is an allowance from a typical curve until bring-up item 1 measures it.
- How Fig. 5's labels map to its traces is disputed between me and the review. The allowance covers both readings.
