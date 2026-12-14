# CAT22 P1 transcription

Transcription of the Cat. 22 card drawing `src-loc-cat22-schematic` (AOC441/3, issue log
ending at Issue 4; see `manuals.md` "Which issue the LoC sheet draws") into the circuit model
under `circuits/cat22/`. Evidence classes are those of `README.md`.

## Inventory

`circuits/cat22/sheet/inventory.ts` lists every part designator printed on the sheet, the
grid square where the part's symbol is drawn, and the region it sits in, plus every
edge-connector pin and supply-rail continuation arrow. It records **no values, types or
connections**, so that the value readings can be checked against a list they did not write
(`tests/circuits/cat22-inventory.test.ts`). Documented: everything in it is read off the
sheet.

### Method

- The scan's single page (a 300 ppi JPEG, 3435 x 4887) was rendered with `pdftoppm -r 300`,
  i.e. at its native resolution, into a private scratch directory. No render or crop is in
  this repository.
- Grid: the border scale was located on the render. Column ticks (A-W) were taken from the
  top ruler, row ticks (1-14, 16, 17; the ruler has no 15) from the left ruler, each about
  187 px apart. The scan is skewed by about 0.6 degrees (the top ruler drops about 43 px
  over 4080 px; the left ruler drifts by a similar amount), so the grid lines were drawn
  across the render with that slope rather than as a square lattice. The render with the
  grid overlaid was then cut into 36 overlapping tiles of 900 x 650 px and every tile was
  read at full resolution, square by square; dense or doubtful spots were re-read in
  2x-2.5x zooms without the overlay.
- Each part is placed in the square containing the centre of its symbol (not its label).
  Many symbols sit on a grid line; those were placed by the side the centre falls on, so a
  part near a line may be cited in the neighbouring square elsewhere.
- Test points (circled numbers with a dot, per the sheet's key) are not parts and are not
  listed. Edge-connector pins (circled numbers without a dot, circled letters) and the
  supply-rail arrows that leave or enter each block are listed in `SHEET_CONTINUATIONS`.
- Independent sweep: the render was OCRed with tesseract in overlapping tiles and every
  designator-shaped token compared with the list. Every token not in the list was a misread
  of something already in it or not a designator (transistor types such as BC168 read as
  "C168", "AOC441" as "C441", D801 as "D861", 8 read as 6 in R820/R825/R831, R285/R286 and
  R483 misread, C503 as "C508"). The OCR sweep found no part missing from the list.

### Regions

Region boundaries follow the dashed block outlines and titles drawn on the sheet. The grid
range given is the range of the listed parts' squares, not of the outline.

| region | block on the sheet | parts' squares | parts | R, C, Q, D/ZD, other | continuations |
| --- | --- | --- | --- | --- | --- |
| input_stages | Input amplifier and low-pass filter | C-H, 13-17 | 25 | R 14, C 7, Q 4 | 3 |
| filter_driver | Filter driver | I-K, 13-17 | 14 | R 8, C 3, Q 3 | 2 |
| band4_filter | Band 4 filter | K-M, 13-16 | 10 | R 6, C 2, Q 2 | 2 |
| band3_filter | Band 3 filter | L-M, 11-12 | 10 | R 6, C 2, Q 2 | 3 |
| band2_derivation | Band 2 filter | K-M, 5-6 | 16 | R 10, C 2, Q 4 | 2 |
| band1_filter | Band 1 filter | K-M, 2-3 | 12 | R 7, C 2, Q 3 | 2 |
| compressor_band4 | Band 4 compressor | N-W, 13-17 | 71 | R 41, C 11, Q 10, D 9 | 6 |
| compressor_band3 | Band 3 compressor | N-W, 9-12 | 71 | R 41, C 11, Q 10, D 9 | 6 |
| compressor_band2 | Band 2 compressor | N-W, 5-8 | 71 | R 41, C 11, Q 10, D 9 | 6 |
| compressor_band1 | Band 1 compressor | N-W, 2-4 | 70 | R 41, C 10, Q 10, D 9 | 6 |
| summation | Noise reduction signals addition stage | I-K, 9-12 | 18 | R 8, C 5, Q 2, D 3 | 2 |
| mode_switches | S1, S2, outside the addition-stage outline, captioned as mounted externally | H, 10-11 | 2 | S 2 | 3 |
| output2_amplifier | Output 2 amplifier | H-J, 5-7 | 15 | R 10, C 2, Q 3 | 3 |
| line_amplifier | Line output amplifier | C-G, 5-8 | 31 | R 14, C 5, Q 9, D 3 | 4 |
| meter_amplifier | Meter amplifier | L-M, 8-9 | 13 | R 8, C 3, Q 1, unlabelled 1 | 3 |
| power_supply | Power supply stabilizer | C-G, 9-12 | 28 | R 14, C 4, Q 4, D 4, ZD 2 | 10 |
| oscillator | Dolby tone oscillator and logic | C-J, 1-4 | 57 | R 31 + 1 duplicate print, C 12, Q 8, D 4, ZD 1 | 6 |
| **total** | | | **534** | | **69** |

The notes block (component tolerance key, test-point key, transistor equivalence notes) is
at A-C, rows 2-5; it names Q600, Q703 and Q704 but draws no parts.

`tone_switch` is not a region: the sheet draws the tone oscillator and its switching logic
as one block under one title, and nothing on the sheet separates the two. Splitting it
would need a reading of the circuit, which this inventory does not do.

### Unreadable or unprinted designators

| entry | square | why |
| --- | --- | --- |
| `?M9-1` | M9 | A transistor symbol in the meter amplifier, above Q580, beside C582 and C581, with no designator printed near it (re-read at 2.5x). |
| `?G4-1` | G4 | "R831" is printed twice in the oscillator: on the vertical resistor at F4 (listed as R831) and on the horizontal resistor in series with D803 at G4. One of the two is a misprint; the sheet does not say which, so the G4 one is listed as unreadable rather than renamed. |

### Numbers not drawn

These numbers are absent from an otherwise continuous run. They were looked for and are not
on the sheet (not unreadable): R604 (power supply), C103 (band 1 compressor; bands 2-4 have
Cn03; `manuals.md` already records "none drawn"), R811, C806 and Q804 (oscillator).

### Differences from squares cited earlier in docs/cat22

The earlier citations were made without correcting for the scan's skew. Where this reading
differs:

- R409: O17 here (`manuals.md` gives O16). Its body sits about 20 px above the skew-corrected
  row 17/16 line. R109 O4, R209 O8 and R309 O12 agree.
- Q530: J11 here; `manuals.md` cites J12 for "the base of Q530", the node, where C530 (J12,
  agreed) joins.
- C803: F3 here (`manuals.md` gives E3-E4 for C802 and C803); C802 is E3.
- `manuals.md` calls circle 51 at the band 2 filter output "pin 51". On the sheet it is a
  circle with a dot, i.e. test point 51, not an edge-connector pin.
- Pin D ("Noise reduction override") is drawn twice: at the addition stage (K9) and at the
  oscillator input (C2). Both are listed.

Other cited squares agree: R502 D14, R482 L14, C480 K16, C180 L2, C530 J12, R608 E9.

## Input stages and band filters

`circuits/cat22/sheet/io-and-filters.ts` records, part by part, the regions `input_stages`,
`filter_driver`, `band1_filter`, `band2_derivation`, `band3_filter` and `band4_filter`:
every value, type, tolerance mark and connection, as `SheetBlock`s
(`circuits/cat22/sheet/types.ts`). `tests/circuits/cat22-sheet.test.ts` checks them against
the inventory and against the values already recorded in `manuals.md` and `coverage.md`.
All 87 inventory designators of these regions are carried; none is in `NOT_CARRIED` or
`UNREAD` (`circuits/cat22/sheet/exclusions.ts`).

### Method

- The scan was rendered at its native 300 dpi into a private scratch directory (no render or
  crop is in this repository). Each block was read at 1:1, then every transistor symbol,
  every junction that decides a connection and every doubtful print was re-read at 2x-5x.
- Connections were traced line by line. A junction is a drawn dot; a line crossing another
  without a dot is not a connection.
- Emitter, collector and base come from the symbol (the arrow marks the emitter). Values
  are recorded as printed, the sheet's raised point written as ".". Tolerances come from the
  sheet's key (one solid diamond 1%, two 2%, open diamond 10%). The same key gives the
  defaults: "all other resistors ±5%", "all other capacitors ±20%". A part with no mark has
  no `tolerance` field in the data; a missing field means **the sheet default** (±5% for a
  resistor, ±20% for a capacitor), not an exact value.
- Grid squares are those of the inventory (skew-corrected).

### Conventions in the data

- **Capacitor values printed as a bare number** (C500 "0.047", C180 "0.01") are
  microfarads, and the data says so: `value` is "0.047µF", "0.01µF", and the print is kept
  in `note`. Basis: on this sheet picofarad values always print "pF" (C501 "27pF", C181
  "4700pF") and microfarad values print bare (also C802 "0.01", C807 "0.1" elsewhere on the
  sheet). The sheet test rejects any capacitor value without an F-unit, so a bare number
  can never be parsed as farads.
- **Electrolytics** are printed "<µF>/<V>" (C520 "10/16", C522 "10/25", C280 "10/16",
  C281 "10/25"). The data carries the capacitance in `value` ("10µF"), the voltage in
  `rating` ("16V"), the print in `note`, and the + plate (drawn) as pin `a`.
- **Transistor `value`** repeats the printed type, which is also in `type`.

### Net names

`tp<n>` test points, `pin_<id>` edge pins, `rail_18v` and `rail_10v`, `gnd`, otherwise
`<block>_<description>`. Test points read: 35 (input amplifier output), 36 (input amplifier
emitter feedback node), 34 (input low-pass output), 33 (filter-driver output, the reference
point), 14 (band 4 output), 32 (band 3 output), 51 (band 2 output), 52 (Q281 emitter),
53 (Q282 emitter), 78 (band 1 output).

### Per block

**Input amplifier and low-pass (C-H, 13-17).** Pin 10 Input; R500 2.2M to ground; C500
0.047 into the base network: R501 1M to the 10 V rail, R502 to Q500's base, C501 27pF base
to ground. Q500 (BC169C) and Q501 (2N4058) are a two-transistor feedback amplifier: Q500's
collector drives Q501's base (R503 22K to 18 V, C502 27pF 10% base to collector); Q501's
emitter is on 18 V and its collector is the output (tp35); R504 82 feeds back to Q500's
emitter (tp36), R505 3.3K to ground. Then R506 1K (1%) / C503 1500pF (1%), R507 6.65K (1%) /
C504 220pF (1%), R508 100 into the emitter follower Q502 (BC214, PNP, collector to ground,
R509 6.8K emitter load from 18 V), then the two-pole stage R510 4.75K (1%), R511 4.22K (1%),
C506 390pF (1%) to ground, C505 2700pF (1%) from the R510/R511 junction to the output, R512
100 into the follower Q503 (BC169C, collector on 18 V, R513 5.6K emitter load). Output tp34.

**Filter driver (I-K, 13-17).** tp34 through R520 4.75K (1%) to the base of Q521 (BC169).
Q521 and Q522 (2N4058) form a complementary feedback pair: Q521's collector drives Q522's
base (R525 6.8K from 18 V, C521 27pF 10% base to collector); Q522's emitter is on 18 V, its
collector and Q521's emitter join at the output tp33, R526 1K to ground. Q520 (BC169C) sinks
current from Q521's base node: base biased by R521 68K from 10 V and R522 10K to ground, C520
10/16 from the base, emitter R523 3.40K (1%) to ground. C522 10/25 couples tp33 to pin 6
(O/P 1), R527 47K to ground. tp33 runs down the sheet to C480 (band 4), C380 (band 3), C580
(meter amplifier), R280 (band 2), R180 (band 1) and left to the Output 2 amplifier; traced at
1:1 through every turn and junction dot.

**Band 4 filter (K-M, 13-17).** tp33, C480 2200pF (1%), C481 2200pF (1%) to the node fed by
R480 12K (1%) from 10 V; R481 1K into the follower Q480 (BC169, collector on 18 V); R482 from
the capacitor junction to Q480's emitter, R484 6.8K emitter load; R483 2.2K to the base of
Q481 (2N4058, collector to ground), which is pin S (B4 In); Q481's emitter is the output
tp14, R485 6.8K from 18 V.

**Band 3 filter (K-M, 10-12).** The same circuit: C380, C381 6800pF (1%), R380 11K (1%) to
10 V, R381 1K, Q380 (BC169), R382 5.62K (1%) feedback, R384 6.8K, R383 2.2K, Q381 (2N4058)
base on pin M (B3 In), output tp32 with R385 6.8K from 18 V. tp32 also runs down the left of
the meter amplifier to R287 in band 2 (traced at 1:1).

**Band 2 (K-M, 4-7).** No frequency-setting parts: it subtracts. R280 2.21K (1%) from tp33
to a summing node that is Q283's base and pin J (B2 In). Q281 (BC168) pulls current from
that node through its collector, R282 1.07K (1%) emitter resistor (tp52). Q281's base gets
the band 1 and band 3 outputs: R288 10K (1%) from tp78 and R287 10K (1%) from tp32 meet at
the base of the follower Q282 (BC168, emitter tp53, R286 22K), whose emitter is coupled by
C281 10/25 to Q281's base. Q281's base is biased by R284 330K from above and R285 82K to
ground; R284's top is the base of Q280 (2N4058), a current source into the summing node (R281 1K
emitter resistor from 18 V; base on R283 82K from 18 V, decoupled by C280 10/16 to 18 V).
Q283 (BC168) follows the summing node to tp51, R289 6.8K emitter load.

**Band 1 filter (K-M, 1-4).** tp33, R180 301K (1%), R181 274K (1%); C180 0.01 (2%) from
their junction to the output; C181 4700pF (2%) to ground; R182 1K into the gate of Q180
(SPF321, N-channel); Q180's drain has R183 6.8K from 18 V and drives the base of Q181
(2N4058, emitter on 18 V), whose collector and Q180's source are the output, R184 10K to
ground. R185 2.2K to the base of Q182 (BC168, collector on 18 V), which is pin F (B1 In);
Q182's emitter is tp78, R186 6.8K to ground. tp78 also runs up to R288 in band 2.

### Hard to read, and what was inferred

| part | reading | class | why |
| --- | --- | --- | --- |
| R482 | 4.75K (1%) | Estimated | Printed "4 75K", a fold crease through the gap, no point visible at 5x. Unchanged from `manuals.md`, "Band filters". |
| Q180 | drain to R183/Q181 base, source to the output | Documented (connections); the drain/source naming is inferred | The JFET symbol is drawn symmetric; the naming follows the follower's sense. |
| C520 | - plate to pin 9 | Documented | Its lead crosses the ground line with no dot and meets R524's lower end and the line to pin 9 (Playback mode input). Traced at 1.5x. |
| R289 | 6.8K, no tolerance | Documented | A speck beside the value at 4x is not a diamond. |

Q280-Q282 types, not recorded before: Q280 2N4058, Q281 BC168, Q282 BC168. Q500 and Q503
BC169C, Q501 2N4058, Q502 BC214, Q520 BC169C, Q521 BC169, Q522 2N4058.

Every value cross-checked against `manuals.md` and `coverage.md` P1.01-P1.04 and P1.10
agrees with this reading.

### Not traced here

- Where pin 9 goes beyond the block edge (the mode switches; `mode_switches` region).
- The Output 2 amplifier and meter-amplifier ends of tp33 (later reading tasks). The
  compressor ends of tp14, tp32, tp51 and tp78 are traced in "Compressors" below.

### Estimated

R482 and R502: see "Estimated list" at the end of this document.

### R502 (U6)

**Step (a) did not settle R502 for AOC441/3; step (b) cannot; outcome (c): R502 stays
`{ unprinted: true }`.** Read at 300 dpi:

| copy | drawing | R502 |
| --- | --- | --- |
| `src-loc-cat22-schematic`, D14 | AOC441/3 Issue 4 | no value printed |
| `src-361-manual-jl11201` p. 91 | AOC441/3 | no value printed |
| `src-360-manual` p. 64 (150 dpi source) | AOC441/3 | no value printed |
| `src-361-manual-jl11201` p. 75 | ADC 441 Issue 11 (serial 15000 upwards) | **22K** |
| `src-360-manual` p. 49 (150 dpi source) | ADC 441 | 22K |

Only a different drawing, ADC 441, prints a value. Under `coverage.md`'s per-revision rule
a value read off ADC 441 is not evidence for P1 (plan, Task 3 step 4 (a), as corrected), so
R502 is recorded `{ unprinted: true }`, read off the LoC sheet. ADC 441's **22K** is
recorded in the part's note as the basis for any Estimated value supplied later; such a
value is Estimated, never Documented.

Differences between the two drawings in the input amplifier and low-pass block (p. 75
against the LoC sheet): **R506 2.74K (1%) on ADC 441, 1K (1%) on AOC441/3; R507 12.1K (1%) on
ADC 441, 6.65K (1%) on AOC441/3.** Everything else in the block agrees (R500-R505, R508-R513,
C500-C506, Q500-Q503 types). ADC 441 prints no test-point circles. The filter driver and band
4 filter on p. 75 agree with the LoC sheet part for part. So the drawings differ in the very
block R502 sits in, so even as an estimate 22K assumes R502 was not also changed.

R502's role (step (b)): a series resistor from the input coupling node (C500, R501) to
Q500's base, with C501 27pF from the base to ground. The stage's gain is set by R504 and
R505, not by R502, so no documented level fixes R502. It does set, with C501, the input RF
pole, 1/(2π·R502·C501) (about 268 kHz if R502 were 22K), and it carries Q500's base bias
current from R501.

**Task 6 checks R502 affects**, as the checks stand after the plan's correction (each is
referred to its section's own input; `transcription-simulated.md`). Each runs with the
test-only R502 = 22K, Estimated (basis ADC 441's 22K), and its result is recorded as
conditional on it:

| Task 6 check | can R502 change it? | why |
| --- | --- | --- |
| Band 1, band 3, band 4, each over test point 33 | through bias only | R502 is upstream of tp33, so its pole cancels in the ratio. Q500's base current through R502 still sets DC carried onward to the band filters (last row). |
| Input two-pole stage, tp34 over its own input (Q502 emitter) | through bias only | As the bands: R502 is upstream of Q502's emitter. |
| Band split, H(f) over test point 33 | no (measured) | Upstream of the reference; with R502 at 11K and 44K it moves by under 4e-6 of \|k\|. |
| Operating point (all BJT/JFET bias limits) | yes | Q500's base current flows through R502, shifting the input amplifier's DC; tp35, tp34 and tp33 are DC-coupled onward to the filter driver and to bands 1 and 2. |
| Card-input-referred figures (recorded, not asserted) | yes | The R502/C501 pole is in the path from the card input. |

### Simulated checks (Task 6)

The figures, the model provenance and the operating-point table are in
`transcription-simulated.md` (Simulated). Every run uses R502 = 22K, Estimated, test-only,
with ADC 441's print as its basis.

- **R502.** Every simulated figure is conditional on R502 = 22K (Estimated). The brief's
  instruction to run without a value could not be followed: R502 sits on the only input
  path, so no network driven from the card input can be built without it. The band split
  was measured insensitive to R502: with R502 at 11K and at 44K it changes by less than
  4e-6 of |k|.
- **arg(k) = -0.01 degrees.** k = H(1 kHz), the band split's reference. It is recorded,
  not asserted.
- **Section checks.** Each check is referred to its section's own input (the plan's
  correction during execution). All pass: band 1 -0.050 dB, band 3 +0.120 dB, band 4
  +0.052 dB, and the input stage -0.346 dB.
- **Card-input figures.** Referred to the card input, bands 3 and 4 read -1.51 and
  -1.40 dB. These are kept as data. The cause is the input low-pass, which reads +1.47 dB
  at 20 kHz from the card input. Its parts were re-read and are unchanged.
- **Q180.** Q180 sits at Vgs -2.506 V, close to the Estimated SPF321 model's VTO of
  -3.058 V. The band 1 follower's bias therefore depends on a parameter for which no
  datasheet exists.

## Compressors

`circuits/cat22/sheet/compressors.ts` records the four band compressors (LoC N-W) part by
part as `COMPRESSORS` (`compressor_band1` ... `compressor_band4`). All 283 inventory
designators of the four regions are carried (70 in band 1, 71 in each of bands 2-4); none is
in `NOT_CARRIED` or `UNREAD`.

### Method

Same render and conventions as "Input stages and band filters". Band 1 was read at 2x in
eight tiles and every transistor, diode, polarity mark and doubtful junction re-read at 3x-6x.
Bands 2-4 were then read tile by tile at 2x against the band 1 reading, with every value,
type, tolerance mark, polarity mark and test-point number read in its own band. Because the
four are drawn alike (one difference, below), the data builds them from one reading plus a
per-band record of what differs; the per-band values were each read, not copied.

### The circuit, band 1 (designators n00-n40 in band n)

- **Input and attenuator reference.** The band filter output (tp78) feeds C100 10/16 and
  C101 10/16 in series (both + to the left) to the attenuator input node. Q100 (BC168) is an
  emitter follower from 18 V whose base (tp77) is fed by R100 15K from 9.1 V and returned to
  ground by R101 AOT and R102 AOT in parallel; its emitter (tp76, R103 5.6K to ground) is the
  source reference for both attenuator FETs, and R105 33K returns the attenuator input to it.
- **Gain element (FET attenuator).** R106 10K, then the shunt FET Q101 (SPF321) through
  R107 3.3K; then R108 47K to the shunt FET Q102 (SPF321) at tp73. Q101's gate is fed from
  the control line (tp75) through R104 330K. Q102's gate is fed through R113 330K from tp74,
  which is R110 2.7M to ground and R111 AOT and R112 AOT in parallel to the control line.
- **Make-up amplifier and output.** Q103 (SPF321) gate on tp73, drain to R114 15K (18 V) and
  Q104's base; Q104 (2N4058) emitter on 18 V, collector the amplifier output. R115 18.2K (1%)
  feeds back to Q103's source; C102 22/16 couples that source to tp72, the gain-setting node:
  R116 10K (1%) from the output, R117 AOT and R118 681 (1%) to ground. Bands 2-4 also have
  Cn03 330pF (2%) across Rn15. R120 10K (1%) into the follower Q105 (BC168, collector via R121
  470 from 18 V); Q105's emitter is the compressor output: test point 57, pin B (B1 Out) and
  the band end of R109 11.0K (1%), whose other end is the summation common line.
- **Limiter.** C105 10/16 and C104 10/16 in series (both + up) from Q105's base to tp71, with
  R119 47.5K (1%) to ground and the clipping diodes D100 (cathode on tp71) and D101 (anode on
  tp71), both 1N914, to ground.
- **FET compensation.** R122 39K / R123 2.2K bias Q106 (2N4058) from the output; its emitter
  (tp70) is fed by R124 5.6K from the output, its collector is grounded.
- **Detector.** R125 4.3K from the output and R126 10K from the compressor input (tp78; its
  lower end runs along the bottom line of the block to the input junction) meet at C107
  22/16; Q107 (BC169) is a shunt-feedback amplifier (R127 6.8K base to ground, R128 39K
  collector to base, R129 10K load from 18 V, emitter grounded); Q108 (BC168) is the phase
  splitter, base on Q107's collector with R130 18K to ground, R132 1K collector load (tp69),
  R131 1K emitter load (tp68).
- **Rectifier and integrators.** C108 10/25 and C109 10/16 couple collector and emitter to
  the anodes of D102 and D103 (1N914), each biased by R133 / R134 6.8K from 3.8 V; the
  cathodes meet at tp67, with R135 560K from 3.2 V. Pre-integrator: R136 20K in parallel with
  D104-D105 in series to Q109's base (tp66), R137 20K and C110 0.1µF (10%) to ground. Q109
  (BC169C) follows to tp65 (R138 47K to ground, R139 150K from 9.1 V). Non-linear integrator:
  R140 47K in parallel with D106 (1N914) and D107 (SFD108) in series from tp65 to the control
  line tp75, and D108 (1N914) back from tp75 to tp65. The control line's capacitor is C106
  2.2/16, + on tp75, returned to Q106's emitter (tp70). The control line drives the FET gates
  (R104, R111, R112). The 360 manual's DC table names this point "C106/R140" (`src-360-manual`
  p. 61) [ed-360-manual].

### Vocabulary blocks (settles U3)

Every compressor role begins with its block (`compressor_band<n>_<block>_...`), checked by
the sheet test.

| block | parts (n = band) |
| --- | --- |
| gain element | Cn00, Cn01; Rn00, **Rn01 AOT, Rn02 AOT**, Qn00, Rn03, Rn05 (attenuator reference); Rn06, Rn07, Qn01, Rn04, Rn08, Qn02, Rn13, Rn10, **Rn11 AOT, Rn12 AOT** (attenuator and FET gate networks); Qn03, Rn14, Qn04, Rn15, Cn03 (bands 2-4), Cn02, Rn16, **Rn17 AOT**, Rn18, Rn20, Qn05, Rn21 (make-up amplifier and output follower); Rn22, Rn23, Rn24, Qn06 (FET compensation) |
| detector | Rn25, Rn26, Cn07, Rn27, Rn28, Rn29, Qn07, Rn30, Qn08, Rn31, Rn32 |
| rectifier | Cn08, Cn09, Rn33, Rn34, Dn02, Dn03, Rn35, Rn36, Dn04, Dn05, Rn37, Cn10, Qn09, Rn38, Rn39, Rn40, Dn06, Dn07, Dn08, Cn06 |
| limiter | Cn05, Cn04, Rn19, Dn00, Dn01 |
| summation | Rn09 (mixing resistor into the common line) |

Judgements in this assignment (the vocabulary's meanings are those of `patents.md`):
the make-up amplifier and output follower carry the attenuated signal and have no block of
their own, so they are put with the gain element (the patents' linear limiter); Rn11/Rn12
scale the control voltage onto Qn02's gate and are put with the gain element, not the
rectifier; Cn06 is the control line's integrating capacitor and is put with the rectifier
(smoothing network), though it returns to the FET-compensation emitter. **All five AOT parts
of each band (Rn01, Rn02, Rn11, Rn12, Rn17) sit in the gain element; the detector, rectifier
and limiter hold none.** Cn06 differs by band (2.2µF / 2.2 / 1.0 / 1.0) and sets the
integrator's time constant; Cn07 (22 / 22 / 10 / 10µF) is the detector input coupling.

### What differs between bands

| part | band 1 | band 2 | band 3 | band 4 |
| --- | --- | --- | --- | --- |
| Rn08 | 47K | 10K | 47K | 47K |
| Rn09 (1%) | 11.0K | 11.3K | 8.87K | 9.53K |
| Cn02 | 22/16 | 22/16 | 10/25 | 10/25 |
| Cn03 | not drawn | 330pF (2%) | 330pF (2%) | 330pF (2%) |
| Cn06 | 2.2/16 | 2.2/16 | 1.0/16 | 1.0/16 |
| Cn07 | 22/16 | 22/16 | 10/25 | 10/25 |
| Rn35 | 560K | 560K | 270K | 270K |
| Rn36, Rn37 | 20K | 20K | 10K | 10K |
| Qn09 | BC169C | BC169 | BC169 | BC169 |
| input | tp78 | tp51 | tp32 | tp14 |
| output (pin, test point) | B, 57 | H, 56 | L, 54 | R, 55 |

Test points by function, bands 1/2/3/4: Qn00 base 77/50/31/13; Qn00 emitter 76/49/30/12;
Qn03 gate 73/46/27/9; FET 2 gate divider 74/47/28/10; gain-setting node 72/45/26/8; limiter
71/44/25/7; Qn06 emitter 70/43/24/6; Qn08 collector 69/42/23/5; Qn08 emitter 68/41/22/4;
rectifier output 67/40/21/3; Qn09 base 66/39/20/1; Qn09 emitter 65/38/19/2; control line
75/48/29/11. The DC table of `src-360-manual` p. 61 lists the same numbers for the Qn00,
Qn06, Qn08 and Qn09 points and the control line [ed-360-manual].

Every value cross-checked against `manuals.md` "Compressors" and `coverage.md` P1.05-P1.08
agrees with this reading. No value disagrees.

### Hard to read, and what was inferred

| part | reading | class | why |
| --- | --- | --- | --- |
| Cn00-Cn01 link | not connected to Qn00's base | Documented | Rn00's line to Qn00's base crosses the link between Cn00 and Cn01 with no junction dot, in all four bands (re-read at 6x in band 1). By the sheet's convention that is no connection, so Cn00 and Cn01 are in series and Qn00 is a pure bias follower. |
| Qn01-Qn03 | drain/source naming | Documented (connections); naming inferred | Symmetric JFET symbols; named by the circuit's sense, as Q180. |
| D300 | 1N914 | Documented | The leading "1" is broken (only its top stroke printed), re-read at 8x. |
| Q400 | no test point at its emitter | Documented | A stray "6" is printed over the emitter junction dot; no test-point circle is drawn. |
| R124, R223, R231, Q409 | as recorded | Documented | Small specks beside the prints at 2x are not tolerance marks. |

### AOT parts and R816 (U8)

AOT in the compressors (`AOT_DESIGNATORS`): R101, R102, R111, R112, R117, R201, R202, R211,
R212, R217, R301, R302, R311, R312, R317, R401, R402, R411, R412, R417. An OCR sweep of the
whole render for "AOT" (horizontal and rotated) found, besides these, only R583 (meter
amplifier) and R816, plus the key's own caption. **R816 is printed "AOT"** (oscillator, F2,
vertical print, read at 2x): it sits in parallel with R815 680 from the tone multivibrator's
emitter line to ground. It is in the oscillator region, which is not carried, so it is not in
`AOT_DESIGNATORS`. R583 joined that list when the meter amplifier was read (next section).

## Summation, outputs, meter amplifier, line amplifier and power supply

The reading of the remaining regions (addition stage and clipper, the Dolby Tone switch,
the externally mounted mode switches, Output 2 amplifier, meter amplifier, line amplifier,
power supply stabilizer, and what of the oscillator is not carried) is in
`transcription-outputs.md`. With it every inventory region is read: `READ_REGIONS` holds
them all, and every inventory designator is carried once or listed once in `NOT_CARRIED`.
R537's far end is Q531's collector, test point 60 (U11).

### R583 (U7)

**The convention, as the 360 manual states and tests it** [ed-360-manual]:

- The meter amplifier (Q580, Q581) is an amplifier with a low output impedance for a meter
  that has its own rectifier diodes; it is driven from the filter driver output (Output 1),
  the "reference point". Dolby Level (185 nWb/m) should give 300 mV there, and the meter
  amplifier then gives 1.85 V on pin 2 (3.2 V for 320 nWb/m); its gain is set at
  manufacture by selecting R583 (`src-360-manual` p. 41).
- The module's meter output is an AC signal; the 360 interface rectifies it with a voltage
  doubler working with the meter amplifier's output capacitor (C581) and scales it for the
  panel meter (p. 33). The rectifier is in the host unit, not on the card.
- The Cat. 35 test set checks it: the module oscillator's 850 Hz sine (pin A, 290-310 mV
  a.c.) is fed into the module input (pin 10); Output 1 reads 290-310 mV a.c., and in the
  METER AMP position pin 2 reads 1.8-1.9 V a.c., 0 V d.c. (pp. 57, 68). The voltage table
  gives the same 1.8-1.9 V at test point 63, "Q581 c", with tp33 at 290-310 mV (p. 60). The
  oscillator frequency is 850 Hz (pp. 16, 42).
- Not stated: the test set's input impedance at pin 2, and whether its meter reads rms,
  average or peak. The target is a ratio of two readings of one sine on one instrument, so
  the detector law cancels if the amplifier is linear.

`R583_CHECK` (`summation-and-outputs.ts`) records this: stimulus 300 mV at 850 Hz at tp33;
measured, the AC voltage on pin 2; `quantity: "unknown"` (AC; detector law not stated);
stages, the thirteen meter amplifier parts; `analysis: "ac"`. No rectifier or meter
ballistics sit between tp33 and pin 2, so a small-signal AC analysis checks it and the
value is not provisional.

**Derivation (Derived).** Target gain 1.85 / 0.300 = 6.167 from tp33 to pin 2 at 850 Hz.
Q580 and Q581 form a series-feedback pair; with infinite loop gain the gain is
1 + R585 / (R586 || R583), which gives R583 = 360 ohm. A small-signal solve with the DC
operating point included (C580, C581, C582 and R587 as drawn; a script in the private
scratch directory, not in this repository) gives **R583 = 344 ohm** for Q580 hFE 250 and
Q581 hFE 150, and 333-351 ohm over Q580 hFE 125-500 and Q581 hFE 75-300. A 10K load on
pin 2 moves it to 343 ohm, a 2K load to 339 ohm. Assumptions: 10 V rail at 10.2 V (p. 60);
Vbe 0.62 V (Q580) and 0.65 V (Q581); Early voltages 100 V and 50 V; tp33 driven from a low
impedance; the test set's reading of tp33 and of pin 2 use the same detector law. The
value of a part selected per unit was whatever met the target on that unit; 344 ohm is the
design-centre estimate under these assumptions, and nearer E96/E24 values (340, 348, 330,
360) give 1.86, 1.84, 1.88 and 1.82 V for 300 mV.

**Cross-check that does not agree.** With 344 ohm the same model puts tp63 at about 11.5 V
DC; the 360 manual's table gives 10.5 V (p. 60), and its stated DC tolerance is ±0.5 V
(the note on the power-supply table of the same page). The DC and AC gains are set by the
same resistors (no emitter bypass), so no R583 value meets both the 6.17 AC gain and
10.5 V. Not resolved: the bias divider's supply, Q580's Vbe or the table's rounding would
each move it. Recorded, not adjusted.

## Card model and its checks (Task 7)

`cat22Card({ supplied, bandsOff })` (`circuits/cat22/index.ts`) carries all 476 sheet parts;
a band that is off loses its Rn09 and nothing else. Lift check, ideal sources: bands 3 and 4
rise 5.221 dB (5.22 ± 0.05 dB, pass). R583 check (AC, `R583_CHECK`, R583 344 ohm Derived):
pin 2 reads 1.859 V (1.85 V ± 2%, pass). **Lift at the full summing node (Simulated, not
asserted):** 4.43 dB at 1 kHz, 4.18 dB at 9 kHz, 3.41 dB at 20 kHz, for band 3 and for band 4
alike. Figures, assumptions and what is not included: `transcription-simulated.md`, "Card model".

## Estimated list

Every part classed Estimated and every designator whose value must be supplied (AOT or
unprinted). A value supplied for any of them is Estimated (or Derived, where a later task
derives it and says so).

<!-- estimated-list:start -->
- R482: 4.75K read from "4 75K" (Estimated; "Input stages and band filters").
- R502: unprinted; basis for a supplied value ADC 441's 22K ("R502 (U6)"); every simulated run that needs it takes 22K, test-only.
- R101, R102, R111, R112, R117: AOT (band 1 compressor).
- R201, R202, R211, R212, R217: AOT (band 2 compressor).
- R301, R302, R311, R312, R317: AOT (band 3 compressor).
- R401, R402, R411, R412, R417: AOT (band 4 compressor).
- R583: AOT (meter amplifier); Derived design-centre value 344 ohm ("R583 (U7)"), the value the R583 check runs with.
- ?M9-1: meter amplifier PNP (the manual's Q581), no designator or type printed; supplied as 2N4058 (Estimated, basis the sheet's BC416LC note) wherever the meter amplifier is simulated.
- R612: 15K read through a stroke (Estimated; `transcription-outputs.md`).
<!-- estimated-list:end -->
