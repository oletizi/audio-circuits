Task 8 report: audio output, selectors, common stage, bypass relays
====================================================================

Status: DONE_WITH_CONCERNS (concerns at the end; none blocks the task, each is recorded in decisions.md).

Commits (branch feature/digital-pedal-platform, pushed):
- ca7b26c4 h7 Seed prototype: audio output stages, selectors and bypass relays
- 46c50a24 h7 Seed prototype: record the unprevented power-down pop in CR-SEED-BYPASS

## What was built

Files created:
- circuits/h7-seed-prototype/blocks/audio-out.ts (146 lines): `audioOutBlock()`, `audioOutNets(x)`, `AUDIO_OUT_PORTS`,
  `VBIAS_OUT`, `VBIAS_OUT_DIVIDER`.
- circuits/h7-seed-prototype/blocks/bypass.ts (94 lines): `bypassBlock()`, `BYPASS_PORTS`, `RELAY_CONTACTS`,
  `NFET_PADS`, `RelayState`; re-exports `coilDrive`, `flybackPeak`.
- circuits/h7-seed-prototype/bypass-drive.ts (106 lines): coil-voltage and flyback figures with sources.
- circuits/h7-seed-prototype/output-paths.ts (~230 lines): output analysis networks, `outputPath(codec, x)`,
  `rev5CodecToHeaderGain`, `biasedFollowerVpp`, `seedOutPinCurrent`, `JACK_OUTPUT_VPP`, `JACK_LOAD_OHMS`.
- tests/circuits/h7-seed-prototype-audio-out.test.ts (~330 lines), tests/circuits/h7-seed-prototype-bypass.test.ts
  (~170 lines). Split in two to stay under 500 lines; the bypass tests are the second file.
- docs/h7-seed-prototype/firmware-notes.md.

Files edited (each minimal):
- parts.ts: C0G_220P (Vishay K221J15C0GH5TL2), TRIMMER_20K (Piher PT6KV-203A2020), with THT_PARTS rows.
- levels.ts (Task 7): `LevelPath.pin` optional; `pinSafety` throws, naming why, on a path without one. No other change.
- supplies.ts (Task 5): `VA_RESISTORS.outputBiasDividerOhms` and `railVaBudget().outputBiasA` (VBIAS_OUT's divider,
  0.22 mA at 12.6 V). VA_PROTO minima unchanged to 3 decimals (8.396 / 7.942 / 10.810 V).
- blocks/codec-path.ts (Task 6): `diffBlock` exported (one keyword) so the output analysis solves the real
  difference amplifiers.
- tests/circuits/h7-seed-prototype-audio-in.test.ts (Task 7): the circular `1 + duals.length + 2` replaced by
  `duals.length === 2`; the real rail count is in the Task 8 test over the composed blocks.
- docs/h7-seed-prototype/decisions.md: new section "The audio output (plan Task 8)" and a Task 8 note under
  CR-SEED-OPEN-ESD.

## The circuit, per channel

- Seed level stage (u_olvl, TLC2272): SEED_AUDIO_OUT_x -> C_SO 10 uF bipolar (UES1H100MPM) -> R_OLIN 20.0k ->
  inverting node; feedback R_OLF 36.0k + 20k trimmer as rheostat; in+ VMID_PROTO. Gain 1.80 to 2.80. R_SO_BLEED 1M
  pin to GND. Output = sel_out_x pin 1.
- sel_out_x: 1 Seed side, 2 centre, 3 CODEC_OUT_x (Task 6's diff amp). r_cobias_x 1M CODEC_OUT_x -> VMID_PROTO;
  r_obias_x 1M centre -> VMID_PROTO.
- Common output stage: centre -> C_OIN 10 uF bipolar -> follower in+ (u_ocom, TLC2272), R_OCBIAS 100k to VBIAS_OUT
  (33k/24k from VA_PROTO, 10 uF at the node, shared, 0.421 VA). Then analog.md 7.3-7.4 verbatim: R_S 100 Ohm after the
  feedback tap, C_O 220 pF C0G to GND, C_DC 22 uF (UPJ1V220MDD, + toward op-amp) to FX_OUT_x, R_B 100k to GND.
- Bypass: four NMJ6HCD2 TS jacks (j_in_r TN on IN_TIP_L), K_BYP_IN / K_BYP_OUT G6K-2P-Y-DC3 with bypass-relay.md:99-101's
  pins, coils on V_COIL; Q_BYP TN0702 pads 1 S (GND), 2 G (RELAY_GATE), 3 D (RELAY_DRV); R_RELAY_EN 3.9k from RELAY_EN
  (contractNet), R_BPD 15.0k; per coil 1N4148-TAP + 1N5242B. No ESD parts; Q_PFG not carried.

## Rulings recorded (docs/h7-seed-prototype/decisions.md)

- CR-SEED-AUDIO-OUT (stage design, selectors, common stage with follower, biased follower, headroom, allocation,
  check results, passband, polarity, Rev7 provisional method, Rev5 network as read).
- CR-SEED-SEED-OUT-COUPLING (the dispatch's controller ruling: C_SO + bleed; corner; DC; pin-current bound).
- CR-SEED-AUDIO-OUT-PARTS (20k trimmer, C_O part, reused parts, resistor stock).
- CR-SEED-BYPASS (wiring, relay terminal equivalence 2P-Y vs 2F-Y, Q_PFG omitted and its cost, coil drive, flyback,
  bring-up list).
- CR-SEED-RELAY-DRIVER-PINS (TN0702 lead-to-pad mapping, settled from the data sheet, with its weakness and a bench
  check).

Two decisions beyond the dispatch, both mine and both recorded as controller rulings the owner may override:
1. The common output stage has a follower (the dispatch's ">= 10 kOhm" carry cannot be met by analog.md 7.3-7.4's
   passive network, about 9.2 kOhm; VA_ALLOCATION already allotted a dual to "the common output stage").
2. The follower is AC-coupled and biased at 0.421 VA_PROTO rather than VMID_PROTO, because a follower at VMID_PROTO
   hits the TLC2272's input ceiling (VDD+ - 1.5 V) first: 5.31 Vp-p guaranteed at a 9 V adapter, versus 6.64 Vp-p
   biased. Costs one bipolar cap and one resistor per channel and a shared 3-part divider.

## Figures, with sources (all re-computed by the tests)

- Target: 7.59 Vp-p into 10 kOhm at the jack (analog.md:203, :84). Op-amp swing needed 7.677 Vp-p (analog.md:203).
- Rev5 output network (SCH-R5 sheet 4, DS105 p. 15): C54 2.2 uF, R29 47k to AGND, R30 100R (C55/R28/R31 for R).
  Codec-to-header gain into our stage, 1 kHz: 0.9949. WM8731 load: 13.9 kOhm at 1 kHz, 14.5 kOhm at 20 Hz, against its
  10 kOhm test load (WM8731 Rev 4.0 p. 8).
- Rev5 full scale 2.828 Vp-p (WM8731 p. 8, AVDD 3.3 V); Rev7 3.42-3.78 Vp-p (SLAS533B p. 4, 0.8 VCC, 4.5 V +/-5 %,
  provisional) x Rev5's 0.9949 +/-1 dB = 3.03-4.22 Vp-p at the header; board 8.038 Vp-p differential (SLAS533B p. 4,
  5V_A 5.024 V), 4.019 per leg.
- Coupling: codec pin to level-stage output, 20 Hz / 1 kHz: Rev5 0.961, Rev7 0.999 (both > 0.707).
- Passband codec pin to jack (20 Hz / 20 kHz vs 1 kHz): Rev5 -0.36 / 0.00 dB; Rev7 -0.01 / 0.00; board -0.01 / -0.06.
- Selector-centre load: 90.9 kOhm (centre) || 1 MOhm (r_cobias) = 83 kOhm, at 20 Hz, 1 kHz, 20 kHz (>= 10 kOhm).
- Op-amp output current at full level, trim 1: follower 428.7 uA (1 kHz) / 442.0 uA (20 kHz) on the Seed path, 417.7 /
  427.9 uA on the board path; level stage 113.7 uA. All <= 500 uA (VA_ALLOCATION.outputSinkA).
- Headroom (SLOS190H guaranteed rows): level stage 6.81 / 6.36 / 9.20 Vp-p and biased follower 6.64 / 6.12 / 8.70 Vp-p
  at 9 V / 9 V - 5 % / 12 V - 5 % adapters (needs 7.677). 12 V passes, 9 V does not (asserted both ways).
- VA_PROTO budget: 29.07 mA (was 28.85), x 1.5 = 43.6 mA vs 1 A.
- Seed output pin current bound: 6.36 V / 20 kOhm = 0.318 mA (Rev7 vs PCM3060 +/-10 mA, SLAS533B p. 2; Rev5 unrated).
- Coil drive: V_COIL min 3.201 V; each coil 2.85 V at 25 C vs must-operate 2.4 V (Omron K106-E1-11 p. 3) with RDS
  5.0 Ohm (TN0702 VGS 2.0 V row, DSFP-TN0702 p. 2); 2.80 V at an 85 C coil vs power.md:448's 2.978 V: SHORT.
- Flyback: 3.399 + 1.0 + 13.65 = 18.05 V vs TN0702 BVDSS 18.5 V at -40 C (corrected in fix round 1; it first
  compared against 20 V at 25 C).

## Per-revision check results (levelReach, 101 trims, both channels)

| Path | levelReach | jack Vp-p over the travel |
|---|---|---|
| seed-rev5 | pass; also pass at trimmer -20 % and +20 % | 5.01 to 7.79 |
| board | pass | 7.593 (fixed) |
| seed-rev7 | pass at every corner of the provisional bounds | 5.40-8.40 (low source), 7.51-11.69 (high source) |

pinSafety: not applicable on the output side; it now refuses an output path (tested). The Seed pin current bound
stands in for it.

## Tests

- tests/circuits/h7-seed-prototype-audio-out.test.ts and tests/circuits/h7-seed-prototype-bypass.test.ts: 57+
  tests, including the brief's four named ones: "selector outer pins sit at one DC level" (both configs, VA 8.396 and
  12.6 V, trim 0 and 1), levelReach per revision, "bypass continuity with the coils off" (plus coils-on and a
  NC/NO-swap negative control), "polarity matches the firmware note" (inversions counted from the model's phase at
  three trims, both channels, against the note's table).
- Others: ports exact; selector pin order; all parts through-hole (footprints on disk); 7.3-7.4 values verbatim; five
  duals / eight channels counted over power + audio-in + audio-out; VBIAS_OUT divider in the VA budget; follower DC
  bias and C_DC polarity and jack 0 V; Seed pin DC 0 V; coupling corner; WM8731 load >= 10 kOhm; monotonic trim;
  trimmer tolerance; passband; centre load >= 10 kOhm; output currents; headroom 12 V pass / 9 V shortfall; follower
  bias benefit; pin-current bound; relay pin map; tip-normal; no ESD parts with CR-SEED-OPEN-ESD open; TN0702 pads;
  gate divider values; coil drive 25 C pass and 85 C shortfall; flyback under BVDSS.

## TDD

- RED: both test files written first; `bun test` on them: "Cannot find module
  '../../circuits/h7-seed-prototype/blocks/bypass.ts'" (and audio-out.ts), 0 pass, 2 fail, 2 errors.
- Intermediate: after the blocks existed, the firmware note was missing (ENOENT) and the analysis source net was an
  undeclared one-pin net; both fixed. A UnionFind misuse in the test fixed.
- GREEN: `bun test tests/circuits/h7-seed-prototype` 254 pass, 0 fail (after the decisions.md headings existed;
  before them, the parts test's two "ruling recorded in decisions.md" checks failed for the two new parts, as
  designed).

## Full-suite result

Full `bun test`: 3759 pass, 1 fail, across 340 files. The one failure is the known pre-existing one:
tests/stripboard/temp-scratch.test.ts, which flags "schgen-trial/comparator-controls.test.ts: 1 unnamed site(s)".
`bun run typecheck` is clean. verify.sh prints 17 PASS.

## Concerns

1. **Relay coil at hot: the full design's 70 C-ambient claim is not carried.** With the TN0702 (5.0 Ohm row) the coil
   sees 2.80 V at an 85 C coil against 2.978 V; 2.85 V vs 2.4 V at 25 C passes. A lower-RDS through-hole driver would
   close it; that is CR-SEED-NFET's (Task 4) choice, not changed. Also: the RDS row is stated at 50 mA, the coils draw
   about 70 mA; the gate's 2.58 V rests on the Seed's 3V3_D, whose tolerance is unpublished.
2. **TN0702 pinout from a photograph.** Pads 1 S, 2 G, 3 D read from DSFP-TN0702 p. 1's labelled photo (GATE by
   elimination) and p. 5's lead numbering; a diode-test bench check is recorded for Task 12.
3. **Power-down pop not prevented by design.** Q_PFG and the power-fail circuits are absent (spec Non-goals); nothing
   orders the relay release against VA_PROTO's collapse, so a power-down step can reach the jack. (Corrected in fix
   round 1: on this board the step is C_DC's VBIAS_OUT, at most 5.37 V at VA_PROTO 12.6 V and 3.58 V at a 9 V
   adapter. The 4.1 V first written here is the full design's figure, analog.md:233.) Recorded in CR-SEED-BYPASS
   with a bring-up observation.
4. **9 V adapter:** output side guaranteed 6.64-6.81 Vp-p, about 1.2 dB short of full level; 12 V passes. Consistent
   with Tasks 5 and 6.
5. **Edits to earlier tasks' files** (levels.ts, supplies.ts, codec-path.ts, audio-in test), each minimal and stated
   above; reviewers should look at the `LevelPath.pin` change.
6. **Rev5's output network read from a 105 ppi raster** (designators only just legible; values clear). The WM8731's
   output resistance is unpublished (ideal source taken). The polarity count takes each codec's conversion as
   non-inverting; the firmware note names a bench check.
7. **Two design choices of mine** (the follower; its 0.421 VA bias) go beyond the dispatch's text; recorded as
   rulings the owner may override.

Fix round 1 (review task-8-review.md)
-------------------------------------

Important 1, the power-down step understated:
- New `powerDownStepV(va)` in circuits/h7-seed-prototype/output-paths.ts. It returns VBIAS_OUT's highest value: the
  33k/24k divider with its 1 % resistors at their limits, plus the TLC2272A's 1.5 mV offset. C_DC holds that voltage
  against the jack's 0 V, and the whole of it can step onto the jack.
- Figures: 5.37 V at VA_PROTO 12.6 V, 4.61 V at a 12 V adapter 5 % low (10.81 V), 3.58 V at a 9 V adapter (8.396 V).
  The reviewer's 3.53 V at 9 V is the nominal ratio; this bound includes the tolerance.
- CR-SEED-BYPASS now states these bounds and the bring-up observation against them. It cites 4.10 V only as the full
  design's figure (analog.md:233). The concern in this report is corrected.
- Covering test: h7-seed-prototype-audio-out.test.ts, "the power-down step on the jack is VBIAS_OUT's highest, from
  the block's divider...". It recomputes the bound from r_vbo_top and r_vbo_bot as the block builds them, so the test
  moves if those values move. It also asserts the bound is above 4.1 V at 12.6 V, and under VA/2.

Minor, flyback corners:
- flybackPeak() now compares against BVDSS at -40 C, the same temperature as its coil current.
- The temperature factor is NFET.bvdssColdFactor = 0.925. I read it myself off DSFP-TN0702 p. 4's typical curve: a
  straight line from 0.914 at -50 C to 1.131 at 150 C. The reviewer estimated 0.95 (19 V); my reading is lower.
- Result: drain peak 18.05 V against 18.5 V, a margin of 0.45 V, which rests on VF (the 1 V row is stated at 10 mA).
  At room temperature the margin is about 1.95 V. Recorded in CR-SEED-BYPASS.
- Covering test: h7-seed-prototype-bypass.test.ts, "the flyback clamp holds the drain under the TN0702's BVDSS at the
  same -40 C as the coil current" (asserts bvdssV = 18.5 V and peak < bvdssV).

Commands and output:
- `bun run typecheck`: clean.
- `bun test tests/circuits/h7-seed-prototype-audio-out.test.ts tests/circuits/h7-seed-prototype-bypass.test.ts
  tests/circuits/h7-seed-prototype-parts.test.ts`: 149 pass, 0 fail, 3 files.
