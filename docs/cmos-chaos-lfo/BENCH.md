# CMOS chaos LFO - bench procedure

For the owner, who owns the bench and every verdict about this circuit. This document gives
the procedure, what to measure, and tables to write readings into. It states no pass or fail
criterion: what a reading means is yours to decide.

The circuit is `circuits/cmos-chaos-lfo/cmos-chaos-lfo.ts`; its figures and their sources are
in `circuits/cmos-chaos-lfo/datasheet.ts`. What the analysis covers, and what it cannot, is in
`circuits/cmos-chaos-lfo/oscillation.ts` and its test. Nothing there is a measurement of a chip.

## Parts

Values, nets and the full list are in `cmosChaosLfo()`. The designators below are the spec's
(`DESIGNATORS` in the circuit file).

| Designator | Part | Notes |
| --- | --- | --- |
| U1 | CD40106B, DIP-14 | unused inputs (D, E, F) to GND, unused outputs left open |
| RV1, RV2, RV3 | 500K linear, wired as rheostats | RATE A, B, C |
| RV4 | 100K linear, wired as a divider | CHAOS depth |
| R1, R2, R3 | 10K | series stops |
| R4, R12, R13 | 4M7 | coupling |
| C1, C2, C3 | 10u, 100n, 10n | oscillator A timing, picked by SW1 |
| C4, C5 | 10u | oscillators B and C timing |
| C6, C7 | 10u, 100n | CV smoothing, supply bypass |
| R5 | 10K | CV smoothing |
| SW1, SW2 | SP3T, SPDT | timing range, output shape |

**Designator collision.** This circuit's R13 is 4M7. The drive circuit's R13 is 1M. They are
separate schematic pages and separate parts lists, and they may end up on one breadboard: label
the parts physically rather than going by designator.

## Which capacitors must be film

C1 to C5 must be film. A leaky dielectric on a multi-megohm timing node acts like a resistor
to ground there, and it moves the voltage the node is heading toward, which is the asymptote the
oscillator starts from. The model cannot say this: `part.value` is refused on a capacitor
(its value comes from farads) and `PartSpec` has no dielectric field, so nothing in the code
checks the dielectric. This section is the only place the requirement reaches the person with
the parts bin. Record below what was actually fitted.

| Cap | Value | Dielectric fitted | Body marking |
| --- | --- | --- | --- |
| C1 | | | |
| C2 | | | |
| C3 | | | |
| C4 | | | |
| C5 | | | |

## Wiring to the core board

Take `vcc` and `gnd` only from the core board's J1. No signal connection to the core board is
made by this circuit; `cv_out` is the circuit's own output.

## Start-up observation

1. Set RATE (RV1, RV2, RV3) to maximum on all three and CHAOS (RV4) to the setting you choose,
   and record that setting.
2. Bring the rail up.
3. Look at U1 pins 2, 4 and 6 and record whether each is switching.

If one output sits at a rail, fit 250K rate pots in place of the 500K ones and repeat.

Temperature boundary: the part's guaranteed input current rises with temperature. That is one
datasheet row, not two sources. The figures and the corner that uses them are in
`circuits/cmos-chaos-lfo/datasheet.ts` and `tests/circuits/cmos-chaos-lfo-oscillation.test.ts`.
Record the ambient temperature of the bench.

| Item | Reading |
| --- | --- |
| Rail volts at U1 pin 14 | |
| Ambient temperature | |
| RV1 / RV2 / RV3 value fitted | |
| CHAOS setting | |
| Pin 2 (oscillator A) switching? | |
| Pin 4 (oscillator B) switching? | |
| Pin 6 (oscillator C) switching? | |
| Anything sitting at a rail | |
| Pot value changed to 250K? Which | |

## The three RATE knobs will not track

The datasheet's threshold envelope permits a wide period spread between two legitimate parts at
the same knob position (the figure is searched in `periodSpread()`, tested in
`cmos-chaos-lfo-oscillation.test.ts`). Matching rates by dial position is therefore not possible;
the knobs are set by ear, per oscillator.

## Recording `cv_out`

Whether three coupled relaxation oscillators wander or lock is a bench outcome, not a property
any test here asserts. Record `cv_out` across representative RATE and CHAOS settings and keep
the recordings with the run.

| Run | SW1 | SW2 | RV1 | RV2 | RV3 | RV4 (CHAOS) | Recording file | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | | | | | | | | |
| 2 | | | | | | | | |
| 3 | | | | | | | | |
| 4 | | | | | | | | |
| 5 | | | | | | | | |
| 6 | | | | | | | | |
