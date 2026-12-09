# CAT22 P1 transcription: summation, outputs, meter amplifier, line amplifier, power supply

Part of the P1 transcription of `src-loc-cat22-schematic` (AOC441/3, issue log ending at
Issue 4); the method, conventions and inventory are in `transcription.md`, which also holds
the R583 derivation ("R583 (U7)"). This file records the reading of the regions `summation`,
`mode_switches`, `output2_amplifier`, `line_amplifier`, `meter_amplifier`, `power_supply`
and `oscillator`.

Data: `circuits/cat22/sheet/summation-and-outputs.ts` (`SUMMATION`, `TONE_SWITCH`,
`OUTPUT2_AMPLIFIER`, `METER_AMPLIFIER`, `R583_CHECK`) and
`circuits/cat22/sheet/line-and-power.ts` (`LINE_AMPLIFIER`, `POWER_SUPPLY`). What is not
carried, and why, is in `circuits/cat22/sheet/exclusions.ts`. With these, `READ_REGIONS`
holds every inventory region, and the inventory check in `tests/circuits/cat22-sheet.test.ts`
covers the whole sheet: every inventory designator is carried once or listed once.

## Method

Same render and conventions as `transcription.md`, "Input stages and band filters". Each
block was read at 1.5x-2x in tiles, then every transistor symbol, diode orientation,
polarity mark and junction that decides a connection was re-read at 4x-12x. Long wires
between blocks were followed across the sheet at 1x and their crossings checked at 5x. The
360 manual's circuit description (`src-360-manual` pp. 39-47) [ed-360-manual] was read
after the sheet as a cross-check of the sheet's topology; no connection is taken from it.

## Noise reduction signals addition stage (`summation`, LoC I-K 9-12)

- The common line from the four mixing resistors Rn09 (`summation_common_line`) comes down
  into the block to Q530's base, with C530 1500pF (2%) to ground. Q530 (BC168) is an
  emitter follower from 18 V; its emitter is test point 59.
- The NR signal leaves through C533 33/16 (+ at tp59), R534 47K to ground, and R535 100 to
  **pin 8** (Noise reduction signal). The external switch S1 sends it to pin 7 (record) or
  pin 9 (playback).
- Q531 (BC168, emitter grounded) is an inverting stage driven from tp59 through R531 10K,
  with R532 15K collector-to-base and R533 909 base-to-ground; its collector is test point
  60, loaded by R530 3.3K from 18 V.
- The clipper: tp58 is joined to Q531's collector by R537 47K in parallel with D531 and D532
  (1N914, anti-parallel: D531 anode on tp58, D532 anode on tp60), and to the common line by
  C531 and C532 10/16 in series (both + toward Q530). The manual describes Q531 as giving
  the diodes' lower end an out-of-phase signal so that they only clip a combined transient
  (`src-360-manual` p. 47) [ed-360-manual].
- **R537's far end (U11): Q531's collector, test point 60.** The lower line that joins D531's
  cathode, D532's anode and R537's lower end runs right to the vertical from R530 through
  test point 60 to Q531's collector and meets it at a junction dot (re-read at 4x). It
  crosses R531's lead without a dot. The manual's statement that D530's bias comes from
  Q531's collector through this path (+6 V, p. 47) agrees.

## Dolby Tone switch (`tone_switch`)

D530 (1N914) has its anode on tp58 and its cathode on a node with C534 10/25 (+) to ground,
the line to **pin D** (Noise reduction override; the same pin is drawn again at the
oscillator input, C2) and R536 4.7K. R536's lower end runs down out of the block, past the
Output 2 amplifier, into the oscillator block, and joins the **pin 3** line (Dolby tone
on-off) at R830's lower end. R830 10K pulls that line up to the oscillator block's 18 V line.
The control line is therefore D530, C534, R536 and R830; R830 is drawn in the oscillator
region (J4) and carried here as the line's only pull-up. The pin 3 line also runs to R829
and the oscillator's enable logic, which are not carried; with them, the manual gives pin 3
as +15 V when the tone is off (p. 47), so a model of this block alone puts pin 3 higher.
D530 is reverse-biased either way; earthing pin 3 makes it conduct and short the NR signal.

## Mode switches (`mode_switches`)

S1 (play/rec) and S2 (NR in/out) are drawn outside the addition stage's outline, captioned
"Switches mounted externally", wired to pins 7, 8 and 9. They are not on the card and are in
`NOT_CARRIED`; the mode is set by what is connected to pins 7 and 9.

## Output 2 amplifier (`output2_amplifier`, LoC H-J 5-7)

- The summing node is Q541's base: R541 10K (1%) from tp33 (the main path), and Q540's
  collector. The node also runs right and down to the oscillator's switch Q808 (not
  carried); it is the port `output2_amplifier_sum`.
- The record-mode addition: pin 7 (Record mode input) comes down from the switch area,
  crossing the R541 and Q541-base lines without dots, to R544 47K (ground) and C540 10/16
  (- on pin 7). C540's + plate feeds R542 6.81K (1%) into Q540's emitter (test point 61,
  R543 12K to ground). Q540 (BC169C) has its base on R540 47K from 10 V and R545 10K to
  ground; its collector current adds the NR signal into the summing node.
- Q541 (BC169) and Q542 (2N4058, emitter on 18 V, base on Q541's collector with R546 6.8K
  from 18 V) are a feedback pair: Q542's collector (test point 62) feeds back through R548
  2.21K (1%) to Q541's emitter, with R547 3.24K (1%) to ground. Gain 1 + 2.21/3.24 = 1.68,
  which matches the manual's 300 mV to 500 mV (p. 40).
- Output: C541 10/25 (+ at tp62) to **pin 4**, with R549 47K to ground.

## Meter amplifier (`meter_amplifier`, LoC L-M 8-9)

- Input from tp33 (the long vertical from the filter driver that also feeds the band 3
  filter, R280 and R541): C580 10/25 (+ at tp33) into a bias node with R580 68K from 10 V
  and R582 22K to ground, then R581 4.7K to Q580's base.
- Q580 (BC168): collector on R584 6.8K from 18 V and on the base of the unlabelled
  transistor `?M9-1`; emitter is test point 64.
- `?M9-1`: a PNP symbol (emitter arrow pointing in, re-read at 6x) with **no designator and
  no type printed**. Emitter on 18 V, collector on test point 63. The manual calls the meter
  amplifier's transistors Q580 and Q581 (p. 41) and lists test point 63 as Q581's collector
  (p. 60). The sheet's note makes every PNP but Q703 equivalent to BC416LC; that is not a
  type print, so the part is `{ unprinted: true }` and in `SUPPLIED_DESIGNATORS`.
- Feedback: R585 825 (1%) from tp63 to tp64; R586 287 (1%) and **R583 AOT** both from tp64
  to ground. C582 27pF (2%) from Q580's collector to tp63.
- Output: C581 22/16 (+ at tp63) to **pin 2** (Meter signal), R587 100K to ground.

## Line amplifier (`line_amplifier`, LoC C-G 5-8)

- Input: pin 11 through C700 0.1µF to Q700's base, R701 330K from pin 11 to ground, C702
  27pF from the base to ground. Bias: R703 270K from the base to a node with C701 33/6.4
  (+) to ground, R700 39.2K (1%) from the supply, and D700 (1N914) with R702 3.24K (1%) to
  ground.
- Supply: pin 14 (To power, normally pin 13), decoupled by C704 1/50.
- Q700 (BC382): emitter test point 16, R705 1.21K (1%) to ground and R706 6.81K (1%) from
  the output: gain 1 + 6.81/1.21 = 6.63, which matches the manual's 90 mV in for 600 mV out
  (p. 41). Its collector drives Q701 (BC212, emitter follower; collector R707 2.2K to
  ground), whose emitter is loaded by R708 2.2K from the supply and bootstraps Q700's
  collector load through R704 22K. C703 10pF (2%) from Q702's collector back to Q700's
  collector.
- Q702 (BC212, emitter on the supply) drives the output chain from its collector: R711 560
  and D701 (1N4148, cathode at Q704's base) to Q704; Q707 (BC184) with R709 6.81K (1%) and
  R710 2.74K (1%), the bias multiplier; then Q708 (SPF321, gate and source on the ground
  line, a zero-bias current-source load) and, through D702 (1N4148, anode at Q703's base),
  Q703.
- Output stage: Q704 (BFR40, NPN, collector on the supply) and Q703 (BFR80, PNP, collector
  to ground), with emitter resistors R712 and R713, each 6.8 ohm (2%), meeting at the output.
  Q705 (BC184) and Q706 (BC212) sense the current in R712 and R713 and pull the drive away
  from Q704's and Q703's bases.
- The output line carries **pins 12 and N**, drawn as two pin circles over one line; the
  data names the node `pin_12` (`PIN_ALIASES`).

## Power supply stabilizer (`power_supply`, LoC C-G 9-12)

**Carried.** The sheet draws the stabilizer inside the module circuit, fed from the rough
+24 V on pin 15, and the 360 manual tests it as the module's voltage regulator at pin 13
(p. 57). Every other block's rails come from it.

- Series pass: R600 1.8 ohm from pin 15 to Q600's collector (TIP31, drawn with the base
  downward; emitter on the 18 V output). Q601 (2N3702, PNP) drives Q600's base from Q600's
  collector node, with R602 2.7K across its emitter and base. D600 and D601 (printed
  "IS920", in series) run from pin 15 to Q601's base, which R603 1K joins to the error
  amplifier's collector. R601 1.8K (printed "1/2W") runs from pin 15 to the 18 V output.
  D602 (1N4148) runs from the output back to Q600's collector.
- Error amplifier: Q602 (BC167), base on test point 17: R605 5.49K from 18 V and R606 10.0K
  plus D603 (1N4148) to ground, with C600 10/25 across R606. Its emitter goes through R607
  100 to the reference node, ZD600 (BZY88 C6V8, with a 1% diamond) from the 18 V line and
  R608 4.7K to ground; C601 10/25 from 18 V to Q602's emitter. C602 10/35 decouples the
  output.
- Rails: 18 V to pin 13 and "to other circuits"; 10 V (test point 15) through R609 18K, with
  C603 10/25 and no regulator; 9.1 V (test point 84) through R610 1K and ZD601 (BZY88 C9V1);
  3.2 V (test point 37) from R611 3.3K and R613 1.8K, which also bias Q603's base; 3.8 V
  (test point 18) at Q603's emitter (2N4058, collector to ground), fed by R612.
- Earth: pins T and 16 are on the 0 V line; R614 470 runs from it to a chassis-earth symbol.

## Dolby tone oscillator and logic (`oscillator`)

Not carried: not in the audio signal path, and Dolby Tone is modelled as off. Every
designator of the region except R830 is in `NOT_CARRIED` by designator, including C802,
C803, R816 (AOT) and `?G4-1` (the duplicate R831 print). Its edge pins A (oscillator output)
and 1 (record interlock) reach only these parts (`UNCARRIED_PINS`); pins D and 3 are nets of
the tone switch.

## Hard to read, and what was inferred

| part | reading | class | why |
| --- | --- | --- | --- |
| R612 | 15K | Estimated | "15" and a third character that a diagonal stroke runs through into the resistor body, with a dashed line from R611; the same marks are on `src-361-manual-jl11201` p. 91. Read as "K" at 10x from what is visible. |
| `?M9-1` | PNP, type unprinted | Documented (topology) | No designator or type printed; polarity from the symbol at 6x. |
| Q700 | emitter on tp16 | Documented | The emitter arrow is blurred at 12x; the type (NPN BC382), the topology and the manual's "Q700 e" at test point 16 (p. 60) agree. |
| D600, D601 | "IS920" | Documented | Recorded as printed. |
| ZD600 | 1% | Documented | One diamond below the type; the key's 1% mark on a zener. |
| R535, R706, R710 | as recorded | Documented | Specks beside the prints are not tolerance marks. |
| R605, R606, R533 | no tolerance | Documented | E96 values printed without a tolerance mark (re-read at 4x). |

## Edge pins drawn on named nodes

`PIN_ALIASES` (exclusions.ts): pin N is the line amplifier output with pin 12; pin 13 is the
18 V line; pins T and 16 are the 0 V line (`gnd`). `UNCARRIED_PINS`: pins A and 1. The
sheet test's edge-pin check uses both lists, and refuses either list naming a pin that is
itself a net.

## Cross-checks

| value | recorded earlier | this reading |
| --- | --- | --- |
| C530 | 1500pF (2%) | agrees |
| R537 | 47K | agrees; far end now traced |
| D531, D532 | 1N914 | agree |
| Output 2 gain | 300 mV to 500 mV (p. 40) | 1.68 from R548/R547 |
| Line amplifier gain | 90 mV to 600 mV (p. 41) | 6.63 from R706/R705 |
| tp63 DC | 10.5 V (p. 60) | about 11.5 V predicted with the derived R583 ("R583 (U7)" in `transcription.md`); reported, not adjusted |
