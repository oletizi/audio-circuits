# Proposal: parts-selection requirements for pt2399-core and transistor-preamp-staged

Plan Task 9, Step 1 (`docs/superpowers/plans/2026-12-27-part-selection.md`), for the two boards outside the h7 Seed
stack. This is the **proposer's** record. A separate agent reviews these criteria (Step 2) and writes its own verdict
file. Nothing in this document is a review, and the proposer does not review it.

**The code is what binds**, not this table. Each board's `bomRequirements` export sits beside its `bomConditions` in
the circuit module itself: `circuits/pt2399-core/pt2399-core.ts` and `circuits/transistor-preamp/staged-board.ts`.
Neither module changed in any other way. The tables below were generated from those exports by reading them back
through `declaredRequirements`, so the labels, reasons and sources are the ones the code declares.
`tests/bom/board-requirements.test.ts` runs `deriveRequiredNeeds` on each board's real circuit, conditions and
dissipation (the rail-bound arm for pt2399-core, the simulated operating point for the staged board, as `evaluate()`
in `tools/bom/run.ts` chooses). It holds every bought position covered. The review-record check is left for the
reviewer's step.

## How the requirements were chosen

- **Operating conditions**, both boards: ambient 0 to 40 C, "low-voltage, low-power, indoor". Neither circuit's
  documents say otherwise.
- **No position carries a constraint.** I searched each module, its tests and its design notes for a tolerance,
  dielectric, ESR or voltage that a figure takes or a reason requires, and found none:
  - **pt2399-core** is a transcription of a built unit (module header). Its notes cite no passive requirement.
  - **The staged board** states two relevant facts. Stage 1's fixed legs were chosen within a bench resolution of
    "5% resistors" (`docs/superpowers/specs/2026-11-02-staged-preamp-fixed-stage-one-design.md:42-44`). And the
    operator decided "Capacitor voltage ratings are not a concern for the test boards"
    (`docs/superpowers/specs/2026-09-28-transistor-preamp-staged-design.md:42`). The tool still rates each capacitor
    from the 24 V rail, and no constraint is added on top of that.
- **Audio path, pt2399-core.** The two low-pass filters, the summing and mix resistors, and the output RC take
  `audio-precision`, following the role table's "filter" case. The two op-amp feedback capacitors C13 and C14 also
  take `audio-precision`, read from the PT2399 datasheet (below). The input bias resistor and the two electrolytic
  couplers take `audio-coupling`.
- **Off the audio path, pt2399-core.** C1 and C2 on +5V, C3 on REF, and C4 and C5 on CC1 and CC0 take `supply`.
  The datasheet's pin table names REF the "Analog reference voltage (1/2VCC)" and CC0 and CC1 "Current control". All
  three are DC nodes that a capacitor to GND bypasses, which is how the model itself describes them ("PT2399
  reference and internal-oscillator bypassing").
- **Audio path, staged board.** Q3's gain is "R_C / (unbypassed emitter resistance + r_e)" (staged spec :84-86), so
  R10, R11 and R12 are gain-setting and take `audio-precision`, as the role table's "gain-setting" case does on the
  h7 boards. Every bias, coupling and bypass position in the signal path takes `audio-coupling`. That covers stage
  1's R1 to R4, Q3's divider R8 and R9, the follower's R5 to R7, and all eight signal-path electrolytics. C4, the 24
  V rail's decoupling, takes `supply`.
- **Envelopes.** Each envelope is tier 1, `audioPath` true, and names the device the model names:
  - `PT2399` (U1), a single-maker part with no SPICE model here.
  - `2N3904` (Q1 to Q3). The operator's decision is that the design must work with any 2N3904, unmatched (staged
    spec :37, :86).
- **Panel pots (revised after review, verdict at 4c7093cc).** RV5 to RV7 take tier 2 envelopes named
  `25K linear panel potentiometer, 6.35 mm solid round shaft` and `1K linear panel potentiometer, 6.35 mm solid round
  shaft` (see "Changes after review"). Each pot's 3-pin header becomes a footprint line that the tool declares itself
  (`tools/bom/needs.ts`).
- **Footprint positions** for the plain 2.54 mm pin headers: J1 on pt2399-core, and J1 to J3 on the staged board.

## The source read from outside the repository

The PT2399's pin functions come from Princeton's datasheet V1.6 (February 2010), p. 3 "PIN DESCRIPTION". This is the
copy `docs/parts/sourcing-notes.md:556` already names as the readable one
(`static.chipdip.ru/lib/370/DOC004370558.pdf`). It says, verbatim:

- pin 2 REF: "Analog reference voltage (1/2VCC)"
- pin 7 CC1: "Current control 1"
- pin 8 CC0: "Current control 0"
- pins 9-10: "OP amplifier 1 input/output. This pin can be used as modulated/Demodulated integrator by connecting
  capacitor"
- pins 11-12: "OP Amplifier 2 input/output. This pin can be used as Modulated/Demodulated Integrator by connecting
  Capacitor"

The repository's earlier choice of an X7R for all five 100 nF positions (commit `05e62e0`) called the two op-amp
capacitors "supply decoupling and PT2399 oscillator bypassing, not signal path". That reading is refuted for C13
and C14 by the pin table above. It stands for C1, C4 and C5.

## Choices the reviewer should look at first

1. **C13 and C14 (`op1_feedback_cap`, `op2_feedback_cap`) are `audio-precision`, the strictest plausible role.**
   The datasheet makes them the converter's integrator capacitors, so the delayed audio passes through them. Class-2
   ceramics are therefore excluded whichever role applies. Only their tolerance is unsettled: nothing in the
   repository says whether their value must hold within 5 %. That is the owner question below.
2. **The panel pots' envelope names no part number, because the model names none.** `PANEL_POT` in
   `circuits/transistor-preamp/parts.ts` carries a header footprint and a symbol only. The name states the element,
   the taper and the shaft. The current catalog entries (`parts/potentiometer-25k-linear-panel-pot.json`, `-1k-`)
   state no `specs.type` and no shaft parameters. So neither tier matches until the researcher records them, just
   as tier 1 does not match yet for the h7 trimmers.
3. **Stage 1's R1 to R3 are `audio-coupling` (5 %), not `audio-precision`.** The fixed-stage-one design states the
   bench resolution the values were chosen within as "5% resistors", and "the ratio of the two legs sets the bias".
   R3 does set stage 1's gain with Q1's transconductance, but that gain rests on the bias current and the 2N3904's
   spread, not on a 1 % resistor. If the reviewer reads the role table's "gain-setting" as covering R3, it moves to
   `audio-precision`.
4. **R11 is `audio-precision`** although it is also Q3's DC emitter resistor. At signal frequencies it is in parallel
   with the CHARACTER branch, and with CHARACTER at its 1 kOhm end it is a large part of the unbypassed emitter
   resistance that sets Q3's gain.
5. **C1 and C7 (the two emitter bypasses) are `audio-coupling`.** Each sets a low-frequency corner (the recorded
   bass shelf, staged spec :141-148, and "near 10 Hz", :109-110). `audio-precision` would demand film or C0G at 220
   uF and 470 uF, which no part in those radial footprints is.

## Owner questions (plain words)

1. **Delay board, C13 and C14.** On the delay board you built, what tolerance were the two 0.1 uF capacitors at
   pins 9-12, and did the delay sound right? These are the capacitors across the delay chip's two internal
   amplifiers, which the chip uses to turn the audio into its stored form and back. Until you answer, they are held
   to the strictest requirement: film or C0G, within 5 %.

The panel-pot shaft question in the first draft is withdrawn: the repository answers it (see "Changes after review").

## Changes after review (verdict at 4c7093cc)

The reviewer approved pt2399-core. It failed RV5, RV6 and RV7 on the staged board: their envelopes covered only
value and taper, but this board's own order buys set-screw knobs that need a 6.35 mm plain round shaft. The
controller's ruling was applied as follows. Only the staged board's `bomRequirements` changed; pt2399-core.ts did not.

- **Two parameters on each pot.** `shaft-diameter-mm` takes min and max both 6.35, because `equals` is a string
  compare. `shaft-type` takes equals `solid round`. Both cite the same sources:
  - the extras in `boards/transistor-preamp-staged/bom.json` (`knob-19mm-set-screw-6.35mm-shaft` x 3, "knobs for the
    DRIVE, CHARACTER and TRANSFORMER DRIVE panel pots");
  - `parts/knob-19mm-set-screw-6.35mm-shaft.json` ("bored for a 6.35mm (0.25in) round solid potentiometer shaft";
    its `why` adds that a set-screw round bore does not fit a knurled or D/split shaft);
  - `docs/parts/sourcing-notes.md:36`, whose panel-pot default is a "solid shaft".
- **The name carries the shaft.** Tier 1 matches on the name alone and skips the parameters
  (`tools/bom/requirement-fit.ts:104`). I chose to name the device by its electrical value and taper plus its
  shaft: `25K linear panel potentiometer, 6.35 mm solid round shaft`, and the same with `1K`. I did not name the
  currently fitted RV16AF part. That would carry the current choice over as a pin, which Settled 2 rules out, and
  any maker's pot with that element, taper and shaft is the same device as far as this board is concerned. A pot
  with another shaft cannot carry this name honestly, and a different device must state both shaft parameters.
- **`audioPath` stays true**, because all three pots carry the signal. The envelope admits by name the one type
  equal to its `named`, and that type carries a `no-model` check: the shaft is mechanical and changes nothing in the
  circuit, and the element and taper a simulation would see are the line's own, which every candidate already
  meets. Any other type admitted under tier 2 needs its own check added beside it in the module. Until then the
  tool refuses it by name (`requirement-fit.ts:113-123`), which is deliberate.

## The positions, board by board

Designators are each board's own (its `DESIGNATORS` export).

### pt2399-core

24 positions.

| Designator | Component id | Requirement | Why | Constraints / parameters (source) |
| --- | --- | --- | --- | --- |
| C1 | `supply_bypass_local` | `supply` | circuits/pt2399-core/pt2399-core.ts:99-100: C1 100 nF on +5V, the local supply decoupling | none |
| C2 | `supply_bulk` | `supply` | circuits/pt2399-core/pt2399-core.ts:99, :102: C2 100 uF on +5V, the bulk supply decoupling | none |
| C3 | `reference_bypass` | `supply` | circuits/pt2399-core/pt2399-core.ts:105-106: C3 47 uF bypassing pin 2, REF, the "Analog reference voltage (1/2VCC)" (PT2399 datasheet V1.6 p. 3 PIN DESCRIPTION (the copy docs/parts/sourcing-notes.md:556 names)); a DC node | none |
| C4 | `oscillator_cc1_bypass` | `supply` | circuits/pt2399-core/pt2399-core.ts:105, :110: C4 100 nF bypassing pin 7, CC1, "Current control 1" (PT2399 datasheet V1.6 p. 3 PIN DESCRIPTION (the copy docs/parts/sourcing-notes.md:556 names)); a DC control node | none |
| C5 | `oscillator_cc0_bypass` | `supply` | circuits/pt2399-core/pt2399-core.ts:105, :108: C5 100 nF bypassing pin 8, CC0, "Current control 0" (PT2399 datasheet V1.6 p. 3 PIN DESCRIPTION (the copy docs/parts/sourcing-notes.md:556 names)); a DC control node | none |
| C6 | `lpf1_feedback_cap` | `audio-precision` | circuits/pt2399-core/pt2399-core.ts:128: C6 560 pF across LPF1, part of low-pass filter 1 | none |
| C7 | `input_coupling_cap` | `audio-coupling` | circuits/pt2399-core/pt2399-core.ts:113-114: C7 4.7 uF, the input coupling capacitor | none |
| C8 | `lpf1_node_filter_cap` | `audio-precision` | circuits/pt2399-core/pt2399-core.ts:121-122: C8 5600 pF, the LPF1 summing node's filter capacitor | none |
| C9 | `output_node_filter_cap` | `audio-precision` | circuits/pt2399-core/pt2399-core.ts:152: C9 10 nF, the output node's filter capacitor with R5 | none |
| C10 | `output_coupling_cap` | `audio-coupling` | circuits/pt2399-core/pt2399-core.ts:154: C10 10 uF, the output coupling capacitor | none |
| C11 | `lpf2_feedback_cap` | `audio-precision` | circuits/pt2399-core/pt2399-core.ts:140: C11 560 pF across LPF2, part of low-pass filter 2 | none |
| C12 | `regen_node_filter_cap` | `audio-precision` | circuits/pt2399-core/pt2399-core.ts:131-132: C12 5600 pF, the LPF2 / regeneration node's filter capacitor | none |
| C13 | `op2_feedback_cap` | `audio-precision` | circuits/pt2399-core/pt2399-core.ts:143, :146: C13 100 nF across OP2, the second "Modulated/Demodulated Integrator by connecting Capacitor" (PT2399 datasheet V1.6 p. 3 PIN DESCRIPTION (the copy docs/parts/sourcing-notes.md:556 names), pins 11-12): the delay's audio passes through it | none |
| C14 | `op1_feedback_cap` | `audio-precision` | circuits/pt2399-core/pt2399-core.ts:143-144: C14 100 nF across OP1, which the datasheet names the "modulated/Demodulated integrator by connecting capacitor" (PT2399 datasheet V1.6 p. 3 PIN DESCRIPTION (the copy docs/parts/sourcing-notes.md:556 names), pins 9-10): the delay's audio passes through it | none |
| J1 | `power_signal_header` | `footprint` | circuits/pt2399-core/pt2399-core.ts:187-195: J1, a generic 1 x 5 2.54 mm pin header (no MPN, :188-190); pins, rows and pitch are all it needs | none |
| R1 | `lpf1_input_resistor` | `audio-precision` | circuits/pt2399-core/pt2399-core.ts:124: R1 10 kOhm into LPF1-IN, part of low-pass filter 1 | none |
| R2 | `lpf1_feedback_resistor` | `audio-precision` | circuits/pt2399-core/pt2399-core.ts:126: R2 15 kOhm from LPF1-OUT, part of low-pass filter 1 | none |
| R3 | `input_mix_resistor` | `audio-precision` | circuits/pt2399-core/pt2399-core.ts:118: R3 15 kOhm, the input's resistor into the LPF1 summing node; with C8 it sets the input filter and mix | none |
| R4 | `input_bias_resistor` | `audio-coupling` | circuits/pt2399-core/pt2399-core.ts:116: R4 100 kOhm, the input's bias to GND; bias only | none |
| R5 | `output_mix_resistor` | `audio-precision` | circuits/pt2399-core/pt2399-core.ts:149-150: R5 2.7 kOhm from LPF2-OUT, with C9 the output filter | none |
| R6 | `regen_feedback_resistor` | `audio-precision` | circuits/pt2399-core/pt2399-core.ts:134: R6 15 kOhm from LPF2-OUT, part of low-pass filter 2 | none |
| R7 | `regen_input_resistor` | `audio-precision` | circuits/pt2399-core/pt2399-core.ts:136: R7 10 kOhm into LPF2-IN, part of low-pass filter 2 | none |
| R8 | `op2_mix_resistor` | `audio-precision` | circuits/pt2399-core/pt2399-core.ts:138: R8 15 kOhm from OP2-OUT into the LPF2 node, the delayed signal's mix | none |
| U1 | `delay_ic` | `envelope:PT2399` | circuits/pt2399-core/pt2399-core.ts:157-163: U1, the PT2399 echo processor the built unit carries (part.mpn); a single-maker device with no SPICE model here (bomConditions above, point 2), so tier 1: the named device only | tier 1, audioPath true |


### transistor-preamp-staged

30 positions.

| Designator | Component id | Requirement | Why | Constraints / parameters (source) |
| --- | --- | --- | --- | --- |
| C1 | `emitter_bypass_cap` | `audio-coupling` | circuits/transistor-preamp/feedback-board.ts:131: C1 220 uF, Q1's emitter bypass; its corner is the stage's recorded bass shelf (docs/superpowers/specs/2026-09-28-transistor-preamp-staged-design.md:41, :141-148) | none |
| C2 | `input_coupling_cap` | `audio-coupling` | circuits/transistor-preamp/feedback-board.ts:140: C2 10 uF, the input coupling capacitor into Q1 | none |
| C3 | `output_coupling_cap` | `audio-coupling` | circuits/transistor-preamp/feedback-board.ts:142: C3 10 uF, Q1's collector to DRIVE's top | none |
| C4 | `supply_decoupling_cap` | `supply` | circuits/transistor-preamp/feedback-board.ts:144: C4 100 uF, the 24 V rail's decoupling | none |
| C5 | `buffer_output_cap` | `audio-coupling` | circuits/transistor-preamp/buffered-board.ts:56: C5 10 uF, the follower's output coupling capacitor | none |
| C6 | `drive_coupling_cap` | `audio-coupling` | circuits/transistor-preamp/staged-board.ts:105: C6 22 uF, DRIVE's wiper to Q3's base | none |
| C7 | `character_bypass_cap` | `audio-coupling` | circuits/transistor-preamp/staged-board.ts:115: C7 470 uF in the CHARACTER bypass branch, "the bypass corner near 10 Hz" (docs/superpowers/specs/2026-09-28-transistor-preamp-staged-design.md:109-110) | none |
| C8 | `q3_output_cap` | `audio-coupling` | circuits/transistor-preamp/staged-board.ts:120: C8 10 uF, Q3's collector to TRANSFORMER DRIVE's top | none |
| C9 | `buffer_input_cap` | `audio-coupling` | circuits/transistor-preamp/staged-board.ts:123: C9 10 uF, TRANSFORMER DRIVE's wiper to Q2's base | none |
| J1 | `input_header` | `footprint` | circuits/transistor-preamp/staged-board.ts:98: J1, the input header; a 1 x 2 2.54 mm pin header, whose pins, rows and pitch are all it needs | none |
| J2 | `output_header` | `footprint` | circuits/transistor-preamp/buffered-board.ts:58: J2, the output header; a 1 x 2 2.54 mm pin header, whose pins, rows and pitch are all it needs | none |
| J3 | `power_header` | `footprint` | circuits/transistor-preamp/feedback-board.ts:146: J3, the 24 V power header; a 1 x 2 2.54 mm pin header, whose pins, rows and pitch are all it needs | none |
| Q1 | `gain_transistor` | `envelope:2N3904` | circuits/transistor-preamp/feedback-board.ts:139: Q1, stage 1's gain transistor; docs/superpowers/specs/2026-09-28-transistor-preamp-staged-design.md:37 and :86, "Any 2N3904 will do; no matching" | tier 1, audioPath true |
| Q2 | `buffer_transistor` | `envelope:2N3904` | circuits/transistor-preamp/buffered-board.ts:54: Q2, the emitter follower; docs/superpowers/specs/2026-09-28-transistor-preamp-staged-design.md:37 and :86, "Any 2N3904 will do; no matching" | tier 1, audioPath true |
| Q3 | `second_gain_transistor` | `envelope:2N3904` | circuits/transistor-preamp/staged-board.ts:112: Q3, the second gain stage; docs/superpowers/specs/2026-09-28-transistor-preamp-staged-design.md:37 and :86, "Any 2N3904 will do; no matching" | tier 1, audioPath true |
| R1 | `feedback_resistor` | `audio-coupling` | circuits/transistor-preamp/feedback-board.ts:124, circuits/transistor-preamp/staged-board.ts:84: R1 820 kOhm, stage 1's collector-to-base bias leg; the fixed values land within the bench's resolution of "5% resistors" and "the ratio of the two legs sets the bias" (docs/superpowers/specs/2026-11-02-staged-preamp-fixed-stage-one-design.md:42-44) | none |
| R2 | `base_ground_resistor` | `audio-coupling` | circuits/transistor-preamp/feedback-board.ts:125, circuits/transistor-preamp/staged-board.ts:84: R2 270 kOhm, stage 1's base-to-ground bias leg; as R1 (docs/superpowers/specs/2026-11-02-staged-preamp-fixed-stage-one-design.md:42-44) | none |
| R3 | `collector_resistor` | `audio-coupling` | circuits/transistor-preamp/feedback-board.ts:126, circuits/transistor-preamp/staged-board.ts:84: R3 2.7 kOhm, stage 1's collector load, "the E24 value nearest" the tuned leg (docs/superpowers/specs/2026-11-02-staged-preamp-fixed-stage-one-design.md:105); chosen within the same 5 % bench resolution (docs/superpowers/specs/2026-11-02-staged-preamp-fixed-stage-one-design.md:42-44) | none |
| R4 | `emitter_dc_resistor` | `audio-coupling` | circuits/transistor-preamp/feedback-board.ts:129: R4 1.5 kOhm, Q1's emitter DC path; the emitter is fully bypassed (circuits/transistor-preamp/staged-board.ts:23-27), so it sets bias only | none |
| R5 | `buffer_bias_upper` | `audio-coupling` | circuits/transistor-preamp/buffered-board.ts:52: R5 100 kOhm, the follower's base bias, "SOFT ON PURPOSE ... no precise operating point is needed" (circuits/transistor-preamp/buffered-board.ts:16-21) | none |
| R6 | `buffer_bias_lower` | `audio-coupling` | circuits/transistor-preamp/buffered-board.ts:53: R6 100 kOhm, the follower's base bias; as R5 | none |
| R7 | `buffer_emitter_resistor` | `audio-coupling` | circuits/transistor-preamp/buffered-board.ts:55: R7 1.5 kOhm, the follower's emitter load; a follower's gain does not rest on it (circuits/transistor-preamp/buffered-board.ts:16-21) | none |
| R8 | `q3_bias_upper` | `audio-coupling` | circuits/transistor-preamp/staged-board.ts:108: R8 100 kOhm, the upper leg of Q3's stiff base divider (docs/superpowers/specs/2026-09-28-transistor-preamp-staged-design.md:80-84); bias only | none |
| R9 | `q3_bias_lower` | `audio-coupling` | circuits/transistor-preamp/staged-board.ts:109: R9 15 kOhm, the lower leg of Q3's base divider; as R8 | none |
| R10 | `q3_collector_resistor` | `audio-precision` | circuits/transistor-preamp/staged-board.ts:110: R10 5.6 kOhm, Q3's collector load: its gain is "R_C / (unbypassed emitter resistance + r_e)" (docs/superpowers/specs/2026-09-28-transistor-preamp-staged-design.md:84-86) | none |
| R11 | `q3_emitter_resistor` | `audio-precision` | circuits/transistor-preamp/staged-board.ts:111: R11 1.2 kOhm, Q3's emitter DC resistor, and part of the unbypassed emitter resistance that sets its gain beside the CHARACTER branch (docs/superpowers/specs/2026-09-28-transistor-preamp-staged-design.md:84-86, :105-108) | none |
| R12 | `character_floor` | `audio-precision` | circuits/transistor-preamp/staged-board.ts:117: R12 22 ohm, the CHARACTER floor that "caps Q3's gain at about 110" (docs/superpowers/specs/2026-09-28-transistor-preamp-staged-design.md:105-108) | none |
| RV5 | `drive_pot` | `envelope:25K linear panel potentiometer, 6.35 mm solid round shaft+alt` | circuits/transistor-preamp/staged-board.ts:104: RV5, DRIVE, 25 kOhm; an off-board panel pot on a 3-pin header (docs/superpowers/specs/2026-09-28-transistor-preamp-staged-design.md:39), linear as modelled (parts.ts panelPot), with the shaft the ordered set-screw knobs fit | tier 2, audioPath true; shaft-diameter-mm 6.35..6.35 mm; shaft-type = solid round; check no-model for "25K linear panel potentiometer, 6.35 mm solid round shaft" (source: boards/transistor-preamp-staged/bom.json extras (knob-19mm-set-screw-6.35mm-shaft x 3, "knobs for the DRIVE, CHARACTER and TRANSFORMER DRIVE panel pots"); parts/knob-19mm-set-screw-6.35mm-shaft.json ("bored for a 6.35mm (0.25in) round solid potentiometer shaft"; its why: a set-screw round bore does not fit a knurled or D/split shaft); docs/parts/sourcing-notes.md:36 (panel-pot default "solid shaft")) |
| RV6 | `character_pot` | `envelope:1K linear panel potentiometer, 6.35 mm solid round shaft+alt` | circuits/transistor-preamp/staged-board.ts:118: RV6, CHARACTER, 1 kOhm as a rheostat; an off-board panel pot on a 3-pin header (docs/superpowers/specs/2026-09-28-transistor-preamp-staged-design.md:39), linear as modelled (parts.ts panelPot), with the shaft the ordered set-screw knobs fit | tier 2, audioPath true; shaft-diameter-mm 6.35..6.35 mm; shaft-type = solid round; check no-model for "1K linear panel potentiometer, 6.35 mm solid round shaft" (source: boards/transistor-preamp-staged/bom.json extras (knob-19mm-set-screw-6.35mm-shaft x 3, "knobs for the DRIVE, CHARACTER and TRANSFORMER DRIVE panel pots"); parts/knob-19mm-set-screw-6.35mm-shaft.json ("bored for a 6.35mm (0.25in) round solid potentiometer shaft"; its why: a set-screw round bore does not fit a knurled or D/split shaft); docs/parts/sourcing-notes.md:36 (panel-pot default "solid shaft")) |
| RV7 | `transformer_drive_pot` | `envelope:25K linear panel potentiometer, 6.35 mm solid round shaft+alt` | circuits/transistor-preamp/staged-board.ts:122: RV7, TRANSFORMER DRIVE, 25 kOhm; an off-board panel pot on a 3-pin header (docs/superpowers/specs/2026-09-28-transistor-preamp-staged-design.md:39), linear as modelled (parts.ts panelPot), with the shaft the ordered set-screw knobs fit | tier 2, audioPath true; shaft-diameter-mm 6.35..6.35 mm; shaft-type = solid round; check no-model for "25K linear panel potentiometer, 6.35 mm solid round shaft" (source: boards/transistor-preamp-staged/bom.json extras (knob-19mm-set-screw-6.35mm-shaft x 3, "knobs for the DRIVE, CHARACTER and TRANSFORMER DRIVE panel pots"); parts/knob-19mm-set-screw-6.35mm-shaft.json ("bored for a 6.35mm (0.25in) round solid potentiometer shaft"; its why: a set-screw round bore does not fit a knurled or D/split shaft); docs/parts/sourcing-notes.md:36 (panel-pot default "solid shaft")) |
