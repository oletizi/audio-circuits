# VCO current drive - bench procedure

For the owner, who owns the bench and every verdict about this circuit. This document gives
the order to measure things in, how to power the circuit on, and tables to write readings into.
It states no pass or fail criterion: what a reading means is yours to decide. Where it names a
figure to compare a reading against, the figure is attributed to the module or test that computes
it, so you can tell whether it is still current.

The circuit is `circuits/vco-current-drive/vco-current-drive.ts`. Its figures and their sources are
in `circuits/vco-current-drive/datasheet.ts`. What the pin-6 voltage budget covers is in
`circuits/vco-current-drive/budget.ts`, and what the startup hold covers is in
`circuits/vco-current-drive/hold.ts`. All of it is analysis against transcribed figures. Nothing
there is a measurement of a chip, and the first measurements below are what turn it into one.

## Parts

Values, nets and the full list are in `vcoCurrentDrive()`. The designators below are the spec's
(`DESIGNATORS` in the circuit file).

| Designator | Part | Notes |
| --- | --- | --- |
| U2 | TLC2272, DIP-8 | section A follower, section B error amplifier |
| Q1 | 2N3904 | the sink |
| Q2 | 2N7000 | the startup hold |
| D1 | 1N4148 | clamps Q2's gate |
| D2 | 1N4148 | blocks reverse current into pin 6 |
| RV5, RV6 | 100K linear, wired as dividers | DEPTH, CENTRE |
| RV7 | 20K linear, wired as a rheostat | RANGE |
| R6, R7 | 100K | summing resistors |
| R8 | 10K | base stopper |
| R9 | 1K2 | sense floor, the one part specified at 1 % |
| R10 | 47K | fixed delay resistor to ground |
| R11 | 10K | clamp on the summing node |
| R13 | 1M | startup hold bleed |
| C8 | 100p | loop compensation |
| C9, C10 | 100n, 10u | supply bypass and bulk |
| C11 | 2.2u, non-polarized | startup hold coupling |

**Designator collision.** This circuit's R13 is 1M. The LFO's R13 is 4M7. They are separate
schematic pages and separate parts lists, and they may end up on one breadboard: label the parts
physically rather than going by designator.

**C11 is non-polarized, and a polarized part there is a fault.** The gate side of C11 is driven
below ground when the rail falls, which D1 clamps. An electrolytic fitted there is reverse-biased
on every power-down.

Record what was fitted.

| Part | Value fitted | Type / marking | Notes |
| --- | --- | --- | --- |
| R9 | | | |
| R10 | | | |
| R11 | | | |
| R13 | | | |
| C11 | | | |
| D2 | | | |

## Wiring to the core board

Take `vcc` and `gnd` from the core board's J1 and use that 5 V rail. Do not wind a bench supply up
to the chip's recommended maximum: at that rail the worst-case pin-6 budget is not demonstrable
(`circuits/vco-current-drive/budget.ts`, and the budget test records why).

`vco_drive` goes to the PT2399's pin 6 and `cv_in` takes the control voltage.

## Power-on: the permitted rail rise

- **PERMITTED RAIL RISE TIME: 1.0 s maximum.** The rail is switched, not advanced.

Why this is a condition and not a component value. Q2's gate is capacitor-coupled to the rail
through C11, so the gate responds to how fast the rail changes, not to how high it is. A switch, a
plug going in, or a bench supply's output enable raises the rail quickly and satisfies the line
above. Winding a supply up by hand with its voltage knob raises it slowly, and the gate then never
reaches Q2's threshold: the hold does not happen at all. `tests/circuits/vco-current-drive-hold.test.ts`
shows the arithmetic, including that a larger C11 moves the limit rather than removing it.

**When the rail cannot be switched, turn RANGE fully up before powering on.** That puts R_sense at
its largest: R9 plus all of RV7, 21.2K (`senseOhms(net, 1)` in `budget.ts`), which holds back the current the sink can
demand while the chip is in its reset window, with no help from the hold. The resistances to
compare 21.2K with are the datasheet note 5's floor (`noteFiveFloorOhms()`, 1000 ohms) and the recommended
minimum (`recommendedMinOhms()`, 9200 ohms), both in `tests/circuits/pt2399-datasheet.ts`. For the other
end of RANGE's travel, R9 alone at its worst case is `floorOhmsWorstCase(net)` in `budget.ts`,
which is 1188 ohms.

Record the rail's rise time every time you power on, beside whatever you measure at the summing node.

## First measurements, in this order

Nothing is forced into pin 6 at any step. Only the resistors-to-ground load below ever touches it
from outside, and the circuit's own Q1 pulls current out of it through D2.

1. **V6 unloaded.** Power on with the circuit disconnected from pin 6 and measure pin 6 against
   ground. The figure to compare against is the unloaded pin-6 voltage the datasheet reader
   derives, 2.4920 V (`pin6Volts()` in `tests/circuits/pt2399-datasheet.ts`, from the transcribed
   table).
2. **V6 under load, resistors to ground only.** Step a resistor from pin 6 to ground down through
   47K, 33K, 22K, 15K, 10K, 6K8, 4K7, 3K3, 2K2, 1K5 and 1K2, and record at each step the load
   resistance, V6, the resulting current (V6 over the load), the chip's supply current, and the
   clock. Where and with what you measure the clock is your choice, and the same
   point and instrument for every row is what matters; write them in the two rows at the top of the
   first table below, then record the figure beside the others at each step. These rows are what settle whether the quoted supply current already includes a pin-6
   path. No source is connected: the pin is only loaded, never driven.
3. **Hand pin 6 to the drive.** Remove the measurement load from pin 6, the resistor to ground
   from step 2, so that nothing but the circuit is on the pin. Then attach the drive's `vco_drive`
   to J1 pin 3, on the core board's external header. Set RANGE fully up before you attach, as in
   the power-on section: that puts R_sense at its largest, which holds back the current the sink
   can demand the moment the wire lands. From here the circuit's own Q1 is what pulls current out
   of pin 6, through D2.
4. **D2's forward drop at about 1 mA.** Measure the fitted part, not a typical one. The figure
   lets R11 move from 10K to a larger value the real parts allow, which `budget.ts` models.
5. **The hold's release, at the summing node.** Probe SUM (U2 pin 3, Q2's drain). Switch the rail on
   and record how long SUM stays held at ground before it is released, with the rail's rise time
   beside it. The model's nominal figure is `holdSeconds(net, NOMINAL)` in `hold.ts` (1123.8 ms,
   asserted in the hold test, which also carries the shortest and longest corners). That is a
   model of an RC and a transistor threshold. The reading is yours.

| Item | Reading |
| --- | --- |
| Rail volts at U2 pin 8 | |
| Ambient temperature | |
| V6 unloaded | |
| Chip supply current, unloaded | |
| Clock measured at (pin or point) | |
| Clock instrument | |

| Load to ground | V6 | Current (V6 / load) | Chip supply current | Clock |
| --- | --- | --- | --- | --- |
| 47K | | | | |
| 33K | | | | |
| 22K | | | | |
| 15K | | | | |
| 10K | | | | |
| 6K8 | | | | |
| 4K7 | | | | |
| 3K3 | | | | |
| 2K2 | | | | |
| 1K5 | | | | |
| 1K2 | | | | |

| Item | Reading |
| --- | --- |
| D2 forward drop at about 1 mA | |
| Current used for that reading | |

| Power-on | How the rail was raised | Rail rise time | SUM release time | RANGE setting | Notes |
| --- | --- | --- | --- | --- | --- |
| 1 | | | | | |
| 2 | | | | | |
| 3 | | | | | |
| 4 | | | | | |

## What this drive cannot tell you about pin 6

Characterising pin 6 under reverse drive, with current forced into it, needs a current-limited
source, a stated limit, its own approval, and a circuit that is not this one: D2 blocks that
direction deliberately. Do not improvise it here.

## RANGE sets the current scale, so the other two controls recalibrate

R_sense sets the current scale as well as the floor. As RANGE turns, the current a given control
voltage produces changes, so DEPTH and CENTRE settings do not carry from one RANGE position to
another. The ratio of the chip's total pin-6 current at full control to its current with the sink
off moves across RANGE's travel from about 14:1 with RANGE down to about 1.7:1 with RANGE up, on
nominal parts at nominal rail with the fixed 47K at its derived pin-6 voltage. That figure is the
sink current at the controls' maximum (`sinkMilliamps` in `budget.ts`) plus the fixed current,
over the fixed current alone, and `tests/circuits/vco-current-drive-hold.test.ts` re-derives both ends: treat it as the
model's statement of why recalibration is needed, not as a target.

Record the controls as you use them.

| Run | RANGE | DEPTH | CENTRE | Delay or clock reading | Notes |
| --- | --- | --- | --- | --- | --- |
| 1 | | | | | |
| 2 | | | | | |
| 3 | | | | | |
| 4 | | | | | |
