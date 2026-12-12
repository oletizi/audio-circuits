Task 7 report: audio input (common stage, selectors, Seed level stages, levels.ts)

Status: DONE_WITH_CONCERNS (concerns at the end; none changes the circuit in a way that needs a ruling first)

Commit: 893a2db7 "h7 Seed prototype: audio input stages and selectors" (pushed, feature/digital-pedal-platform).

Files
- circuits/h7-seed-prototype/blocks/audio-in.ts (new) - audioInBlock(), audioInNets(x), AUDIO_IN_PORTS
- circuits/h7-seed-prototype/levels.ts (new) - Figure, CodecPathKey, CodecPath, CODEC_PATHS, CheckResult, LevelPath,
  JACK_FULL_SCALE_VPP, REACH_TOLERANCE_DB, rev5HeaderToCodecGain(), trimSweep(n), levelReach, pinSafety, stageGain (re-export)
- circuits/h7-seed-prototype/nodal.ts (new) - complex nodal solver: stageGain, stageResponse, solveAc, solveDc,
  nodeOutflow, AC_GROUND_NETS
- circuits/h7-seed-prototype/input-paths.ts (new) - inputAnalysis(config, seedLoad), inputPath(codec, x),
  commonNet(config, x), scaleTrimmers(network, k), INPUT_CHANNELS
- circuits/h7-seed-prototype/parts.ts (edited) - six new THT parts (C0G_100P, C0G_110P, C0G_160P, C0G_47N,
  RESISTOR_22M, TRIMMER_10K), each in THT_PARTS under CR-SEED-AUDIO-IN-PARTS
- docs/h7-seed-prototype/decisions.md (edited) - new section "The audio input (plan Task 7)": CR-SEED-AUDIO-IN,
  CR-SEED-AUDIO-IN-PARTS, CR-SEED-REV7-PROVISIONAL
- tests/circuits/h7-seed-prototype-audio-in.test.ts (new, 41 tests), tests/circuits/h7-seed-prototype-nodal.test.ts
  (new, 8 tests)
All files under 320 lines.

What was built (per channel x = L, R)
- Common input stage: analog.md 6.2-6.4 verbatim - R_RF 1.0k, C_RF 100p, R_PD 22M, C_IN 47n, R1 1.50M || C1 110p,
  R2 1.00M to VMID_PROTO, C_T 160p, TLC2272 follower (u_in, A=L, B=R). Task 5's finding carried: the 0.4 divider is
  kept, so the follower swings 3.05 Vp-p at full scale (guaranteed follower room at a 9 V adapter: 5.31 Vp-p).
- Selector sel_in_x (1x3 TSW-103): pin 1 SEL_SEED_x (level stage input), pin 2 IN_COMMON_x (follower out),
  pin 3 CODEC_IN_x. r_cbias_x 1M from CODEC_IN_x to VMID_PROTO holds the codec side when unselected/unfitted.
- Seed level stage (u_lvl, TLC2272): inverting about VMID_PROTO; R_LIN 22.0k, feedback R_LF 15.0k + 10k trimmer as
  rheostat (gain 0.682..1.136, monotonic); R_S 1.0k to SEED_AUDIO_IN_x, inside the loop (feedback from the pin side).
- Decoupling 100n + 10u per package (PWR-11).
- Ports exactly as the plan: FX_IN_L/R, CODEC_IN_L/R, SEED_AUDIO_IN_L/R (names from interface-check.ts
  PROTOTYPE_RESERVED_NETS, not contractNet, since pins 16/17 carry no contract signal), VA_PROTO, VMID_PROTO, GND.

Figures with sources (CODEC_PATHS)
- seed-rev5 (all verified):
  - in full scale 2.828 Vp-p: WM8731 Rev 4.0 p. 7, 1.0 Vrms x AVDD/3.3 at 0 dB line gain; AVDD = +3V3_A (SCH-R5 sheet 4
    pin 14), 3.3 V (contract S-10).
  - out full scale 2.828 Vp-p: WM8731 p. 8.
  - headerToCodecGain 0.9999935: SCH-R5 sheet 4 (DS105 p. 15) R24 0R, C35 DNI, C33 2.2 uF into LLINEIN; RINLINE 20k
    minimum (WM8731 p. 7), at 1 kHz. Read by rendering the schematic page and zooming.
  - pin bias 1.65 V: WM8731 p. 7 VMID = AVDD/2, p. 20 line inputs biased to VMID.
  - abs max -0.3..3.6 V: WM8731 p. 6.
- board (all verified): in FS 3.014 Vp-p (SLAS533B p. 3, 0.6 VCC, 5V_A 5.024 V analog.md:73); out FS 8.038 Vp-p
  differential (SLAS533B p. 4); headerToCodecGain 1; pin bias 2.512 V (VBIAS_x, analog.md:159); abs max -0.3..5.324 V
  (SLAS533B p. 2).
- seed-rev7 (all provisional, CR-SEED-REV7-PROVISIONAL): published facts are DS120 p. 12 ("H/W Mode, Single-ended
  VoutX", "Analog VCC 4.5V provided by on board LDO") and SLAS533B. in FS 2.565..2.835 Vp-p (0.6 x 4.5 V +/-5 %);
  out FS 3.42..3.78 Vp-p (0.8 VCC single-ended); headerToCodecGain 0.891..1.122 (Rev5 +/-1 dB); pin bias
  0.90..2.40 V (Rev5 1.65 V +/-0.75 V, holds the PCM3060 centre 0.5 VCC); abs max -0.3..4.575 V (VCC at its
  ruled low bound). settledBy: bring-up on a Rev7 (transfer and DC resistance pin 16/17 to VINL/R, DC at VINL/R,
  codec VCC) or an Electrosmith statement.
- WM8731 source: Cirrus v4.9 returned AccessDenied; read from Wolfson WM8731 Production Data Rev 4.0 Feb 2005
  (sparkfun mirror URL in levels.ts and the ruling). SLAS533B fetched from ti.com. DS105/DS120 fetched from the
  split spec section 16 URLs.

Rulings (all "Controller ruling (the owner may override)", in docs/h7-seed-prototype/decisions.md)
- CR-SEED-AUDIO-IN: topology and values above; R1/R2 1 % rather than 0.1 % (~0.1 dB); the codec-side bleed; R_S
  inside the loop; polarity; VA allocation; the check table.
- CR-SEED-AUDIO-IN-PARTS: KEMET C315C101G1G5TA (100p 2 %), KEMET C326C111GAG5TA (110p 2 %, NOT IN STOCK at either
  supplier), KEMET C326C161FAG5TA (160p 1 %), TDK FG16C0G1H473JNT00 (47n C0G), KOA RK1/4LCT52R226G (22M 2 %; no data
  sheet read, body size unknown, 0207 footprint assumed), Yageo MFR-25FBF52 -1K/-1M/-1M5/-22K/-15K (1M5: Mouser 0,
  Digi-Key 2,108), Piher PT6KV-103A2020 trimmer (PT6 data sheet p. 1: +/-20 %, residual 0.5 % Rn).
- CR-SEED-REV7-PROVISIONAL: the margins above, the 10 kOhm stand-in load for Rev7 (op-amp current only), the WM8731
  source note.

Check results (101-point sweep, both channels; test asserts each)
| Path | levelReach | pinSafety |
| seed-rev5 | pass (jack->pin gain 0.2748..0.4580, needs 0.3707) | pass (pin -0.10..3.40 V at full trim vs -0.3..3.6) |
| board | pass (3.045 Vp-p vs 3.014, +0.09 dB) | pass |
| seed-rev7 | pass at all corners | OPEN (fails where bias is at its 0.90 V low bound; passes at 2.40 V) |
- Rev5 also passes both checks with the trimmer at 0.8x and 1.2x (PT6 tolerance); at 1.2x the pin's low extreme is
  -0.24 V, 0.06 V inside the maximum.
- Polarity: jack to codec, both paths invert once (board: U_ADC; Seed: the level stage), counted from the 1 kHz phase.
- DC: selector outer pins at one DC level (= VMID_PROTO) in seed-default and board-codec at VA_PROTO 8.396 V (9 V
  adapter minimum) and 12.6 V, trim 0 and 1; CODEC_IN_x above the C_AC minus side by > 1 V (VMID_PROTO >= 4.15 V vs
  VBIAS 2.512 V).
- VA allocation: two TLC2272 duals (u_vmid + these 2 + Task 8's 2 = 5). Peak output current at full scale, trim 1:
  follower <= 0.16 mA, level stage 0.16 mA (Rev5 load) / 0.24 mA (Rev7 stand-in), all <= 1 mA.
- Swing at a 9 V adapter: follower 3.08 Vp-p < 5.31; level stage at full trim < 6.81 Vp-p guaranteed output room.

Tests and TDD
- RED: both new test files written first; `bun test` on them failed with "Cannot find module
  '../../circuits/h7-seed-prototype/nodal.ts'" (0 pass, 2 fail, 2 errors). After the solver existed, the DC tests
  failed once more on the solver's own refusal ("rv_lvl_l is a potentiometer and no trim was given"), fixed in the
  test by passing trim 0 and 1. Two nodal fixtures needed ports (model validation), fixed in the test.
- GREEN: tests/circuits/h7-seed-prototype* 181 pass, 0 fail (7 files); new files 41 + 8.
- Negative controls in the test: provisional target passing at one bound and failing at the other -> open (with
  settledBy); a fixture whose full trim puts the pin 0.1 V past its maximum -> fail (and 0.1 V inside -> pass);
  a 50-point sweep is refused.
- typecheck: clean. verify.sh: 17 PASS.
- Full bun test: 3686 pass, 1 fail, 3687 tests across 338 files. The one failure is the pre-existing
  tests/stripboard/temp-scratch.test.ts on schgen-trial/comparator-controls.test.ts (confirmed by re-running it alone).

Concerns
1. C1 110 pF 2 % leaded (KEMET C326C111GAG5TA) showed no stock at Mouser or Digi-Key on 2026-12-02; orderable on lead
   time only. A stocked substitute (or a 100 pF + 10 pF pair) is a parts call for the owner/controller.
2. R_PD 22 MOhm (KOA RK1/4LC) has no data sheet read; its footprint (0207) is assumed, not checked against its body.
3. Rev7 pin safety stays open until bring-up; the ruling says set the Rev7 trimmer from a measured level, not to its end.
4. Overload: R_S 1k limits current into the Seed's codec pin when the level stage clips, but the WM8731 publishes no
   input current rating, so this is not a checked protection. The full design avoids an AC-coupled codec pin for this
   reason (analog.md 4); a Seed's pin is AC-coupled by the Seed itself.
5. The compensated divider is solved without analog.md's 2-8 pF parasitic at node T, so the follower reads 0.403 at
   1 kHz (+0.07 dB). The passband (analog.md 6.7) is not re-checked for the TLC2272 / THT parts in this task.
6. The selector's centre pin is the follower's output with no series resistor; the codec-side C_AC (22 uF) charge path
   at a shunt move goes through the follower and r_cbias only (both sides already at VMID_PROTO, so no DC step).
7. stageGain takes an optional 5th argument (hz, acGround) beyond the brief's 4; AC ground defaults to the named
   AC_GROUND_NETS constant (the prototype's supply/reference nets). Task 8 may pass its own list.


Fix round 1 (review task-7-review.md, Important 1-4)

Commit: 7f25e3a6 "h7 Seed prototype: audio input, fix round 1" (pushed).

Changes
1. C1 110 pF: found a stocked part at the same value. KEMET C320C111F3G5TA, 110 pF C0G 1 % 25 V, 2.54 mm leads,
   Mouser 80-C320C111F3G5TA, 216 in stock (`bun run parts search 110pF C0G leaded radial`). The value is unchanged,
   so no response needed recomputing. 25 V is enough because C1 sits between two nodes at VMID_PROTO.
2. R_PD 22 MOhm: KOA's site gave no PDF at any URL tried, and neither supplier lists a KOA data sheet. Replaced with
   Vishay VR25000002205JA100 (22 MOhm 5 %), Mouser 594-VR2522M5%, 2,591 in stock; Digi-Key 345. Data sheet: Vishay
   document 28907, rev. 03-Jun-2025. p. 2 gives the 5 % range up to 22 MOhm. p. 8 gives body diameter 2.5 max, L1 6.5
   max, L2 7.5 max, leads 0.58. The 0207 P10.16 footprint clears L2, and its 0.8 mm drill takes the leads. Its drawn
   body is 6.3 mm, 0.2 mm under the VR25's L1; this is recorded for the layout's courtyard check.
3. CR-SEED-SEED-COUPLING (controller ruling, recorded):
   - c_seed_x is a Nichicon UES1H100MPM, 10 uF 50 V bipolar (CAT.8100N p. 1-2: 8 x 11.5 mm, 3.5 mm spacing).
     Footprint: Capacitor_THT:C_Radial_D8.0mm_H11.5mm_P3.50mm, which is on disk. Mouser 9,704 in stock;
     Digi-Key 10,445.
   - It sits between LVL_SENSE_x (after R_S, where the feedback is now taken) and SEED_AUDIO_IN_x.
   - r_seed_bleed_x, 1 MOhm, runs from SEED_AUDIO_IN_x to GND.
   - Bipolar, because the Seed-side bias on a Rev7 is unknown. At power-up our side also starts from 0 V.
   - Corner, as pin/LVL_SENSE at 20 Hz:
     - Rev5: C_SEED in series with C33 (1.80 uF) into 20 kOhm gives 4.4 Hz (0.977 at 20 Hz).
     - Rev7, with 7 kOhm and 13 kOhm stand-ins (analog.md:190's 7-13 kOhm): 2.3 Hz and 1.2 Hz (0.994 and 0.998).
   - The Rev7 analysis load is now `seed-rev7-low` / `seed-rev7-high` (REV7_INPUT_OHMS).
   - pinSafety now rests on the Seed pin's own bias, which C_SEED makes true.
   - The bring-up step for Task 12 is recorded: with the board unpowered, measure the DC resistance from pin 16/17 to
     VINL/VINR before a Rev7 is seated.
4. CR-SEED-SEED-OVERDRIVE (controller ruling, recorded):
   - New circuits/h7-seed-prototype/overdrive.ts, overdrivePinCurrent(codec).
   - The bound: output swing 0 to 12.6 V (vaProtoMax; SLOS190H p. 1 rail-to-rail, which over-states the p. 8
     guaranteed rows); a rail-to-rail step reaches the pin through the coupling capacitors; the clamp is taken at the
     supply rails with no diode drop. Neither data sheet gives the diode figure, so this over-states the current.
   - R_S is raised from 1.0k to 2.2k, inside the loop, so the gain is unchanged. At 1.0k the Rev7 bound would have
     been 11.7 mA, over the PCM3060's +/-10 mA (SLAS533B p. 2, which I had missed before).
   - Results: Rev5 4.98 mA peak, unrated (the WM8731 Rev 4.0 p. 6 states no input current). Rev7 5.32 mA peak, inside
     10 mA.
   - Bring-up rule recorded: trims start at minimum, and the input is not overdriven with a Seed fitted.

Also, from the minor items:
- The selector DC test now asserts the specific net per configuration (no `??`).
- The WM8731 source note says it is hosted by a third party and was not cross-checked against the current revision.
- The Rev5 AVDD nominal choice is stated.
- The power-up transient through C_SEED/C33 (about 0.45 V at the WM8731 pin) is recorded as an open observation.
- The passband re-check is recorded as open for the plan in CR-SEED-AUDIO-IN.
- Minor 5, the VA_ALLOCATION count, is unchanged and left for Task 8 or the top-level assembly.
- Minor 6, DC output current: with C_SEED no op-amp here sources DC into a load.

Re-derived figures (seed-default unless stated; trim 0..1)
- Stage gain jack to Seed pin: 0.2748..0.4580 (unchanged; C_SEED's 1 kHz loss is negligible).
- seed-rev5: levelReach pass; pinSafety pass (pin -0.10..3.40 V at full trim).
- board: levelReach pass (3.045 Vp-p vs 3.014); pinSafety pass.
- seed-rev7: levelReach pass at all corners; pinSafety open, 2 of 4 corners pass. The failing corner is bias 0.90 V at
  full trim, where the pin reaches -0.657 V. settledBy names the bring-up measurements.
- Op-amp peak output current at full scale, trim 1: follower 0.16 mA; level stage 0.159 mA (Rev5) and 0.321 mA
  (Rev7 7 kOhm), all under 1 mA.
- Overdrive: Rev5 4.98 mA (unrated), Rev7 5.32 mA (against 10 mA).

Covering tests (tests/circuits/h7-seed-prototype-audio-in.test.ts, now 49 tests)
- "none of our DC reaches the Seed pin" runs for each of the three loads, in both configurations, at trim 0 and 1 and
  at VA 8.40 and 12.6 V: the header is at 0 V and LVL_SENSE is at VMID.
- "C_SEED's corner into the Seed's input is below 20 Hz" runs for each of the three loads.
- "the Rev7 stand-in spans the full design's 7-13 kOhm codec input spread".
- "worst-case pin current through R_S with the stage at its rails": checks the hand formula, R_S = 2200, Rev5 unrated,
  and Rev7 under the PCM3060's 10 mA.
- The parts test covers the new SEED_COUPLING_10U entry: its through-hole footprint and its ruling heading.

Commands and output
- `bun run typecheck`: clean.
- `bun test` on the audio-in, nodal, parts and population test files: 157 pass, 0 fail.
- verify.sh: 17 PASS.
- Full `bun test`: 3696 pass, 1 fail, out of 3697 tests in 338 files. The failure is the known temp-scratch test
  (mkdtemp site in schgen-trial/comparator-controls.test.ts), the same one as before.
