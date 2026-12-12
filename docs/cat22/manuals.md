# Manuals and Dolby drawings

Task 4 of the CAT22 source search. It records what each manual and Dolby drawing held in
the private repository contains for the Cat. No. 22: whether the circuit is drawn, which
drawing and issue, component values, the calibration procedure and reference level, test
points, and response curves. It also answers the patent questions carried from
`patents.md` against the Cat. 22 drawings.

Status as of 2026-12-09, compiled by the Task 4 agent from the private copies listed in
`sources.md`. Nothing here reproduces a manual page. Values, topology and drawing
identifiers are recorded with their citation; text is paraphrased, not quoted.

## How to read the citations

- **PDF p. N** is the page index in the held PDF file (the file named in `sources.md`).
  Where the scanned page carries its own number, it is given too (for example "printed
  10.11").
- **The Cat. 22 circuit sheets are cited by grid square.** Each sheet has a border grid:
  columns A to W along the top, rows numbered along the left edge from 1 at the bottom. On
  the sheets read here the row ruler is printed 1 to 14, then 16, 17: there is no row 15.
  A citation such as "LoC O8" means grid column O, row 8 of `src-loc-cat22-schematic`.
  Grid squares were read from 300 dpi renders; a part near a grid line may sit in the
  neighbouring square.
- **Tolerance marks** are the sheets' own key (LoC grid A-C, rows 3-5): one filled diamond
  ±1%, two filled diamonds ±2%, open diamond ±10%, other resistors ±5%, other capacitors
  ±20%. "AOT" means adjusted on test. Below, "(1%)" and "(2%)" after a value transcribe those
  marks.
- **Evidence classes** are those of `README.md`. A value read off a drawing or a manual is
  **Documented**. A corner frequency or Q computed from drawn values is **Derived**, with
  its assumptions stated, unless a value it rests on is itself inferred (**Estimated**), in
  which case the result is Estimated too.
- **Revision of each value** (ids defined in `revisions.md`). A value read off the LoC
  sheet belongs to `cat22-aoc441-3-i4`; a value read off the serial-15000 sheet on
  `src-361-manual-jl11201` p. 75 belongs to `cat22-adc441-i11` and says so. A value or
  statement taken from a manual's text, not from a circuit sheet, carries the manual
  edition's label in brackets where it is cited: `[ed-360-manual]`, `[ed-361-manual]`,
  `[ed-361-manual-jl11201]`. Those editions date from no earlier than October 1976 and their
  Cat. 22 drawings are at `cat22-adc441-i11` / `cat22-aoc441-3-i4`, but their text is not
  tied to an issue and may be older than the drawings bound with it. A value from a
  magazine article on the A301 belongs to `host-a301`.

## The Cat. 22 circuit drawings found

Two different Dolby circuit sheets for the Cat. 22 exist in the held copies, each in
several scans, plus a block diagram. The table lists each scan.

| drawing (as read) | title | issue log on the sheet | where held (source, PDF page, scan resolution) |
| --- | --- | --- | --- |
| AOC441/3 | Cat. 22 Noise Reduction Module Circuit, Test Point Locations; "(c) Dolby Laboratories Inc 1971"; printed mark "L76/165" | Issues 1-4, handwritten in the left margin (below) | `src-loc-cat22-schematic` p. 1 (colour, 300 dpi, title block present); `src-360-manual` p. 64 (150 dpi, bottom edge and title block cut off, "L76/165" visible); `src-361-manual` p. 88 (150 dpi, title block cut off); `src-361-manual-jl11201` p. 91 (300 dpi bilevel, title block present) |
| ADC 441 (also read as AOC 441; see below) | Cat. 22 Noise Reduction Module Circuit, Serial No. 15000 upwards; "(c) Dolby Laboratories Inc 1971"; printed mark "L76/164" | Issues 1-11, handwritten in the left margin, with one change note (below) | `src-361-manual-jl11201` p. 75 (300 dpi bilevel, title block present); `src-360-manual` p. 49 (150 dpi, title block present, margin mostly illegible); `src-361-manual` p. 58 (150 dpi, title block cut off) |
| AOB 441 | Cat. 22 Noise Reduction Module Block Diagram, (c) 1971 | none seen | `src-361-manual-jl11201` p. 62 (printed 10.2); the same diagram is on `src-360-manual` p. 36 and `src-361-manual` p. 45 (compared at thumbnail size only) |

How the scans relate (Derived, from comparing them): the AOC441/3 scans share the same
layout, the same "L76/165" mark and the same handwritten margin log, written in the same
place. The handwriting therefore was on the master the prints were made from, not added to
one copy. The same holds for the ADC 441 scans and their longer log.

### Drawing number of the LoC sheet

The title block of `src-loc-cat22-schematic` (below the frame, grid R-W) reads
**AOC441/3**. At 300 dpi the second character is round on both sides, matching neither the
straight-backed "D" of "Drawing" on the same line; it is a letter O or a zero, which this
typeface does not distinguish. "ADC441/3" is ruled out for this sheet. The suffix "/3" is
not explained on the sheet. It could be a sheet number within the 441 set (the block
diagram is AOB 441 and the full circuit is ADC/AOC 441), but that is a guess, not a reading.

The serial-15000 sheet's title block on `src-361-manual-jl11201` p. 75 reads **ADC 441**:
there the second character has a straight left side like the "D" of "Drawing". The 150 dpi
copy on `src-360-manual` p. 49 is too coarse to separate O from D. Whether Dolby used two
prefixes or one of the scans misleads is not settled. Other Dolby drawing numbers seen in the
held copies use the prefix AO: AOB 441 (block diagram), "AOC 369" (Model 361 interface
circuit, `src-361-manual` p. 40), "AOC 9105" (Model 365 frame, `src-365-manual`, recorded in
`sources.md`).

### Issue log of AOC441/3 (the LoC sheet)

Handwritten in the left margin, outside the frame, beside rows 1-4. Read from
`src-loc-cat22-schematic` at 300 dpi and cross-checked on `src-361-manual-jl11201` p. 91.

| entry | date as written | reading confidence |
| --- | --- | --- |
| Issue 1 | not reliably legible (one short underlined date); the fragment reads about ".../10/7?" | low |
| Issue 2 | not reliably legible; possibly "10/8/7?" | low |
| Issue 3 | 26/6/74 | confirmed |
| Issue 4 | 27/10/76 | confirmed |

The earlier reading (`sources.md`: Issue 3 26/6/74, Issue 4 27/10/76) is confirmed. No
change note is attached to any of the four entries.

### Issue log of ADC 441 (serial 15000 upwards)

Handwritten in the left margin beside rows 1-14 of `src-361-manual-jl11201` p. 75 (300 dpi;
legible there). The 150 dpi copy on `src-360-manual` p. 49 shows the same sequence of eleven
entries and the same Issue 10 note, but is not legible enough to read the dates.

| entry | date as written |
| --- | --- |
| Issue 1 | 21/1/71 |
| Issue 2 | 23/2/71 |
| Issue 3 | 10/3/71 |
| Issue 4 | 13/4/71 or 15/4/71 |
| Issue 5 | 21/10/71 (faint) |
| Issue 6 | 12/4/72 |
| Issue 7 | 24.10.72 |
| Issue 8 | 11/3/74 |
| Issue 9 | 26/6/74 (first digit of the day faint) |
| Issue 10 | 9-1-75, "CH. No. 389", with a note listing four changes (next paragraph) |
| Issue 11 | 27.10.76 |

The Issue 10 note says, in substance: C180 was 0.01 at ±2%; C802 and C803 were ±10%;
C5?0 was ±2% (the middle digit reads as 3 or 8; C530 fits, see below); R6?8 was 1.2K (reads
as R648; there is no R648 on either sheet, R608 is the nearest). It gives the old values
only, so the new ones are read off the sheets.

Two dates coincide (Documented, both logs): AOC441/3 Issue 3 and ADC 441 Issue 9 are both
26/6/74, and AOC441/3 Issue 4 and ADC 441 Issue 11 are both 27/10/76.

### Which issue the LoC sheet draws

**Not fully settled.** What the evidence shows:

- The log on the sheet ends at Issue 4, 27/10/76, and the log was on the master (above). The
  sheet as printed is therefore at least the state of AOC441/3 Issue 4. Derived.
- The parts named in the ADC 441 Issue 10 note, compared on both sheets:

  | part | LoC AOC441/3 (grid) | ADC 441 Issue 11, `src-361-manual-jl11201` p. 75 | matches the Issue 10 change? |
  | --- | --- | --- | --- |
  | C180 | 0.01 (2%), L2 | 0.01 (1%) | LoC shows the old tolerance |
  | C530 | 1500pF (2%), J12 | 1500pF (1%) | LoC shows the old tolerance, if the note means C530 |
  | C802, C803 | 0.01 (1%) each, E3-E4 | 0.01 (1%) each | LoC shows the new tolerance |
  | R608 | 4.7K, E9 | 4.7K | both differ from the noted 1.2K, if the note means R608 |

  So the LoC sheet carries some of the Issue 10 changes and not others, at least in its
  tolerance marks. It is not an exact copy of ADC 441 at Issue 11.
- Spot comparison of values the two sheets share (Documented, both sheets): band filters
  R180 301K, R181 274K, C181 4700pF (2%), R380 11K, R382 5.62K, C380 and C381 6800pF, R480
  12K, C480 and C481 2200pF, R280 2.21K, R287 and R288 10K; mixing resistors R109 11.0K,
  R209 11.3K, R309 8.87K, R409 9.53K. All agree. R482 reads "4 75K" on both sheets (a gap,
  no visible point; see the band 4 filter below), so the two agree as read but its value is
  not established by either. A full part-by-part
  comparison was not made; on p. 75 the compressor sections are faded and many values
  there are not legible.

## `src-loc-cat22-schematic`: what the sheet draws

**The sheet is at component level with values for the whole module.** Every block named in
its title list is drawn with part references, values and tolerance marks, and the AOT parts
are marked AOT rather than given a value. Exceptions found: R502 (input amplifier, D14) has
no value printed; the AOT resistors (R101, R102, R111, R112, R117 and their counterparts in
bands 2-4; R583 in the meter amplifier) have no value by design. The other blocks were not
searched part by part for missing values. Transistors carry type numbers (SPF321 FETs, BC168/BC169/BC169C,
2N4058, others); a note says NPN types other than Q600 and Q704 are equivalent to BC414LC, and
PNP types other than Q703 to BC416LC (grid A-C, rows 3-4; corrected 2026-12-09, the
rows were first given one too low).

Blocks and where they sit (Documented, block titles on the sheet):

| block on the sheet | grid | plan block(s) (patents.md vocabulary) | drawn at component level, with values |
| --- | --- | --- | --- |
| Input amplifier and low-pass filter | C-H, 13-17 | io-stages | yes (R502 value missing) |
| Filter driver | I-K, 13-17 | io-stages (drives the four filters; the reference point) | yes |
| Band 4 filter | K-M, 13-17 | band4-filter | yes, except R482's value, which reads "4 75K" (below) |
| Band 3 filter | K-M, 10-12 | band3-filter | yes |
| Band 2 filter | K-M, 4-7 | band2-derivation | yes |
| Band 1 filter | K-M, 1-4 | band1-filter | yes |
| Band 1 to Band 4 compressors | N-W, 1-5 / 5-8 / 9-12 / 13-17 | gain-element, detector, rectifier, limiter | yes |
| Noise reduction signals addition stage | H-K, 8-12 | summation, limiter (overshoot clipper) | yes |
| Output 2 amplifier | H-J, 5-8 | io-stages, summation (record-mode addition) | yes |
| Line output amplifier | C-G, 5-8 | io-stages | yes |
| Meter amplifier | K-M, 7-10 | calibration | yes (R583 AOT) |
| Power supply stabilizer | C-G, 8-12 | (not in the vocabulary) | yes |
| Dolby tone oscillator and logic | C-J, 1-5 | calibration | yes |

Test points: the sheet is the "test point locations" drawing. Circled numbers with a dot are
test points (key at grid A-C, row 4); circled numbers without a dot and circled letters are
edge-connector pins. Each band's filter output and compressor output are on lettered pins:
B1 In F and B1 Out B; B2 In J and B2 Out H; B3 In M and B3 Out L; B4 In S and B4 Out R
(Documented, at each band's filter and compressor). These letters match the pins F, J, M, S
named in the Dolby support email recorded in `sources.md` (`src-gs-361-mod`).

### Band filters (values and derived corners)

All Documented from `src-loc-cat22-schematic` unless marked.

- **Band 1 filter (L1-L4): a two-pole low-pass.** R180 301K (1%) and R181 274K (1%) in series;
  C180 0.01 (2%) from their junction to the output; C181 4700pF (2%) to ground; R182 1K into
  the gate of FET Q180 (SPF321), with Q181 (2N4058) as the follower; Q182 (BC168) buffers the
  output to pin F and the band 1 compressor. Derived, assuming a unity-gain follower and
  ideal parts: corner 80.8 Hz, Q 0.73.
- **Band 3 filter (L11-M12): a two-pole high-pass.** C380 and C381 6800pF (1%) in series;
  R382 5.62K (1%) from their junction to the output; R380 11K (1%) from the transistor input
  to the 10 V rail; R381 1K; Q380 (BC169), Q381 (2N4058). Derived, assuming unity gain and the
  10 V rail as AC ground: corner 2.98 kHz, Q 0.70.
- **Band 4 filter (L13-M17): a two-pole high-pass of the same form.** C480 and C481 2200pF
  (1%); R480 12K (1%) to 10 V; R481 1K; R482 in the feedback position; Q480 (BC169), Q481
  (2N4058). **R482's value is not read; it is inferred.** Re-read 2026-12-09 at the scans'
  native 300 dpi on both sheets: the LoC sheet (L14) reads "4 75K", with a fold crease
  running through the gap between "4" and "75"; the ADC 441 sheet (`src-361-manual-jl11201`
  p. 75, a bilevel scan that drops decimal points generally) also reads "4 75K", a gap with
  no visible point. Both 4.75K and 475K are E96 values. 4.75K is **Estimated** (an inference,
  not a reading), on two grounds: the gap sits where a point would be; and with 4.75K the
  filter corner falls at the 9 kHz the manual documents for band 4 (`src-360-manual` p. 44) [ed-360-manual],
  while 475K would put it at 0.96 kHz with Q 0.08. With 4.75K the corner computes to
  9.58 kHz, Q 0.79; because it rests on an Estimated value, that corner is Estimated too, not
  Derived.
- **Band 2 filter (K4-M7): no frequency-setting capacitors.** Its only capacitors are C280
  10µF/16V (supply decoupling) and C281 10µF/25V (coupling). R280 2.21K (1%) takes the
  filter-driver signal; R288 10K (1%) takes the band 1 filter output and R287 10K (1%) the
  band 3 filter output (traced on the sheet, M6 and up to M12); R282 1.07K (1%) is in
  Q281's emitter. Q280-Q283; output via Q283 to pin 51 and the band 2 compressor.
- **All four filters are fed from one line from the filter driver output.** Traced at 300 dpi
  for band 4 (C480 joins the filter-driver output, K16); for bands 1-3 the vertical line was
  followed at reduced resolution.
- **Input low-pass (C-H, 13-17):** passive R506 1K / C503 1500pF (1%) and R507 6.65K (1%) /
  C504 220pF (1%), then a two-pole stage R510 4.75K (1%), R511 4.22K (1%), C505 2700pF (1%),
  C506 390pF (1%). Derived for the two-pole stage alone: 34.6 kHz, Q 1.31. The 360 manual
  calls it a two-stage active 34 kHz low-pass (`src-360-manual` p. 39, printed 10.5)
  [ed-360-manual].

### Compressors: values that differ between bands

The four compressors are drawn with the same parts in the same places (n = band number).
The AOB 441 block diagram names their stages, in signal order: FET attenuator (Qn01, Qn02),
amplifier (Qn03, Qn04), emitter follower (Qn05), amplifier (Qn07), phase splitter (Qn08),
full-wave rectifier, pre-integrator, emitter follower (Qn09), non-linear integrator, with
"FET compensation" (Qn06) (`src-361-manual-jl11201` p. 62; Documented)
[ed-361-manual-jl11201]. On the circuit
sheet the FET attenuators are SPF321 shunt FETs behind series resistors Rn06 and Rn08; the
rectifier diodes are Dn02, Dn03; Dn00, Dn01 (1N914), at test point 71 in band 1 and reached
through Cn04/Cn05, are the limiting diodes the 360 manual names (`src-360-manual` p. 47,
printed 10.13; the non-linear limiter text on p. 46 is poorly scanned) [ed-360-manual].
Stage-by-stage reading of the integrators and the gate network (Rn35-Rn40, Dn04-Dn08) was
not done.

Where the values differ between bands (Documented, `src-loc-cat22-schematic`; grid squares
are band 1 / 2 / 3 / 4):

| part (n = band) | band 1 | band 2 | band 3 | band 4 | grid of Rn09 |
| --- | --- | --- | --- | --- | --- |
| Rn09 (mixing resistor to the addition stage) | 11.0K (1%) | 11.3K (1%) | 8.87K (1%) | 9.53K (1%) | O4 / O8 / O12 / O16 |
| Rn08 (second attenuator series resistor) | 47K | 10K | 47K | 47K | |
| Cn03 (across Rn15) | none drawn | 330pF (2%) | 330pF (2%) | 330pF (2%) | |
| Cn02 | 22µF/16V | 22µF/16V | 10µF/25V | 10µF/25V | |
| Cn06 | 2.2µF/16V | 2.2µF/16V | 1.0µF/16V | 1.0µF/16V | |
| Cn07 | 22µF/16V | 22µF/16V | 10µF/25V | 10µF/25V | |
| Rn35 | 560K | 560K | 270K | 270K | |
| Rn36 | 20K | 20K | 10K | 10K | |
| Rn37 | 20K | 20K | 10K | 10K | |
| Qn09 type | BC169C | BC169 | BC169 | BC169 | |

The same in all four bands: Rn06 10K, Rn15 18.2K (1%), Rn16 10K (1%), Rn18 681 (1%), Rn19
47.5K (1%), Rn20 10K (1%), Cn04 and Cn05 10µF/16V, Cn08 10µF/25V, Cn09 10µF/16V, Cn10 0.1µF
(10%), Rn39 150K, Rn40 47K, Rn38 47K. Rn01, Rn02, Rn11, Rn12, Rn17 are AOT in every band.

### Summation and the record/playback path

Documented, `src-loc-cat22-schematic` and `src-360-manual`:

- Each band output (Qn05, pins B, H, L, R) goes through its mixing resistor Rn09 to a common
  line (vertical at about column N, rows 1-16) that runs to the base of Q530 in the addition
  stage (J12), with C530 1500pF to ground there. The 360 manual describes the four
  compressor outputs as fed to the addition stage through R109, R209, R309 and R409, with
  Q530 an emitter follower (`src-360-manual` p. 47, printed 10.13) [ed-360-manual].
- D531 and D532 (1N914) in the addition stage clip the combined transient when two or more
  bands' limiting diodes conduct, with Q531 setting their threshold; D530 shorts the noise
  reduction signal when the Dolby Tone line is earthed (`src-360-manual` p. 47)
  [ed-360-manual]. This is the
  final non-linear limiter of US 3,903,485 (limiter 111, `patents.md`) in function.
- The noise reduction signal leaves on pin 8 and returns through an external changeover
  switch to pin 7 (record) or pin 9 (playback). In record it is added at Q540's emitter in the
  Output 2 amplifier; in playback it enters Q520 in the filter driver, which subtracts it
  across R520 (`src-360-manual` pp. 39-40, printed 10.5-10.6). Earthing pin 7 makes the
  module a linear amplifier (p. 47). All of this bullet: [ed-360-manual].

## Answers to the carried patent questions

### Band edges

**The Cat. 22 bands are 80 Hz low-pass, 80 Hz to 3 kHz, 3 kHz high-pass and 9 kHz
high-pass**, the edges of US 3,903,485 (and of US 5,907,623), not the 30-150 Hz / 150 Hz-1.5
kHz / 1.5-5 kHz / 5-20 kHz of US 3,846,719.

- Documented: the 360 manual's filter description gives 9 kHz for the band 4 high-pass, 3 kHz
  for band 3, an 80 Hz low-pass for band 1, and 80 Hz to 3 kHz for band 2
  (`src-360-manual` p. 44, section 10.9) [ed-360-manual]. The same text is in
  `src-361-manual` pp. 53-54 [ed-361-manual]. The AOB 441 block diagram labels the filters
  80Hz, 3kHz, 9kHz (`src-361-manual-jl11201` p. 62) [ed-361-manual-jl11201].
- Derived: the drawn values give 80.8 Hz (band 1) and 2.98 kHz (band 3). Band 4 gives
  9.58 kHz only with R482 taken as 4.75K, an Estimated value (above), so that corner is
  Estimated and does not independently confirm the 9 kHz edge.
- Band 3 is a high-pass, not a 3-9 kHz band-pass: above 9 kHz bands 3 and 4 overlap. Band
  layout as drawn: two-pole filters, Q 0.73 and 0.70 for bands 1 and 3 (Derived), 0.79 for band 4
  (Estimated, as above). For the A301, Dolby wrote that
  bands 1, 3 and 4 used 12 dB/octave filters with these same edges
  (`src-audio-1968-dolby`, June 1968, PDF p. 22, magazine p. 20) [host-a301]; the A301 is
  not the Cat. 22.

### Band 2: subtraction, or its own filter

**Band 2 is derived by subtraction**, as the Sony patent says, not by a band-pass filter of
its own as the Dolby patents draw it.

- Documented: the 360 manual says band 2 is obtained by subtracting the band 1 and band 3
  outputs from the wideband signal, so that its amplitude and phase response complements
  bands 1 and 3; bands 1 and 3 are summed at Q282 by R287 and R288, inverted by Q281, and
  combined with the wideband signal by R280; Q280 supplies a matching DC current so that no
  DC flows in R280 (`src-360-manual` pp. 44-45, section 10.9) [ed-360-manual].
- Documented on the drawing: the band 2 block has no frequency-setting capacitor, and its
  inputs are the filter-driver line (R280), the band 1 filter output (R288) and the band 3
  filter output (R287) (above).
- Derived, assuming ideal followers, Q281 transconductance set by R282 alone, and R287 = R288
  averaging the two outputs: the subtracted (B1 + B3) term is weighted about 1.03 relative to
  the input term. That is a design-intent estimate from the drawn values, not a measured
  balance.
- The A301 used the same complementary-band-2 approach (`src-audio-1968-dolby`, June 1968,
  PDF p. 22) [host-a301].

### Does the patents' "Path n" match the Cat. 22's band n

**Yes for US 3,903,485 and US 5,907,623; in order only for US 3,846,719.**

- US 3,903,485 numbers Path 1 to Path 4 as 80 Hz low-pass, 80 Hz-3 kHz band-pass, 3 kHz
  high-pass, 9 kHz high-pass (`patents.md`). The Cat. 22 drawing's Band 1 to Band 4 filters
  are the same four, in the same order (Band 1 = 80 Hz low-pass per `src-360-manual` p. 44
  [ed-360-manual] and the AOB 441 label "80Hz" [ed-361-manual-jl11201], drawn at
  `src-loc-cat22-schematic` K-M 1-4, whose values give a Derived 80.8 Hz corner, "Band
  filters"; Band 4 = 9 kHz high-pass per `src-360-manual` p. 44 [ed-360-manual], drawn at K-M
  13-17). Documented: the band edges from the manual text and the AOB 441 label, the
  blocks' positions from the sheet.
- US 5,907,623 lists (a) below 80 Hz, (b) 80 Hz-3 kHz, (c) above 3 kHz, (d) above 9 kHz, the
  same order.
- US 3,846,719 also numbers its paths from low to high frequency, but with other edges, so
  its path 1 (30-150 Hz) is not the Cat. 22's band 1 in frequency.

### What else the drawing settles or leaves open against `patents.md`

- **Gain element.** The Cat. 22 compressors use shunt FET attenuators (SPF321), not the
  diode attenuator D1, D2 of US 3,846,719 Fig. 8 / US 3,903,485 Fig. 20. The patents' Fig. 8
  values are therefore not Cat. 22 values. US 3,818,244 (shunt FET limiter) is the closer
  disclosure; whether its feedback arrangement is the Cat. 22's is not settled here (that
  needs a stage-by-stage read of Qn01-Qn03 and the Rn39/Rn40 network, not done).
- **Non-linear limiters.** The drawing has one in every band (Dn00, Dn01) and one after the
  sum (D531, D532): the arrangement of US 3,903,485 Fig. 17 and Fig. 18, not US 3,846,719
  Fig. 7 (path 4 only).
- **Band filters.** Drawn at component level here; the patents give only block diagrams.

## Per-manual findings

| source | Cat. 22 schematic present (PDF page) | drawing and issue | component values | calibration procedure and reference level | test points | response curves |
| --- | --- | --- | --- | --- | --- | --- |
| `src-loc-cat22-schematic` | yes, p. 1 (the whole sheet) | AOC441/3, log to Issue 4 (27/10/76) | yes, all blocks (exceptions above) | none on the sheet; the meter amplifier and Dolby tone oscillator are drawn | yes: the sheet is the test-point drawing | none |
| `src-360-manual` | yes: p. 49 (ADC/AOC 441, serial 15000 upwards, 150 dpi) and p. 64 (AOC441/3, 150 dpi, cut off at the bottom); per-block extracts with the circuit description, pp. 37-47 | p. 49: log of eleven issues, dates not legible at this resolution; p. 64: same log as the LoC sheet | yes, on both sheets (legibility limited at 150 dpi) | All values in this cell: [ed-360-manual]. Dolby Level = 185 nWb/m (Ampex Operating Level), which should give 300 mV at the reference point (filter driver output, Output 1); the meter amplifier then gives 1.85 V on pin 2 (3.2 V for 320 nWb/m); its gain is set at manufacture by selecting R583 (p. 41, printed 10.7). Maximum input sensitivity 300 mV for Dolby Level (p. 39). Output 2 raises 300 mV to 500 mV (p. 40). Line amplifier 90 mV in for 600 mV out (p. 41). Unit calibration for 360 Series record and playback (p. 29); Dolby Level and Dolby Tone definitions (p. 16, section 5). AOT parts, a part in the +9 V regulator and the compressor FETs are selected at the factory and not user-repairable (p. 56). | test-point location page p. 59; voltage tables pp. 60-62 (printed 12.7-12.9) with DC values per test point and AC values with the NRM Test Set Cat. No. 35; all values in this cell [ed-360-manual]; Cat. 35 checks at each compressor output (Qn05 emitter): Gain 16-18 mV, Law 1 55-65 mV, Law 2 67-77 mV (p. 61; also p. 58) | Fig. 4.3 (a) record, (b) playback, (c) differential component transfer sketches, p. 13 (see `published-curves.md`) |
| `src-361-manual` | yes: p. 58 (ADC/AOC 441 layout, 150 dpi, title cut off) and p. 88 (AOC441/3, 150 dpi, title cut off); circuit description with per-block extracts pp. 46-57 | as `src-360-manual` | yes, as above | All values in this cell: [ed-361-manual]. Same reference point and Dolby Level as the 360 manual. Model 361 calibration in three conditions (A standard level and standard Dolby Level; B elevated recording level with standard Dolby Level; C elevated level with user-selected Dolby Level), pp. 16-25 (printed 8.5-8.15); it says the pre-1975 procedures remain usable for condition A (p. 16). Dolby Level for VU meters, peak meters and optical tracks, p. 6 (section 5.3-5.6). | test-point page p. 68; voltage tables pp. 69-70 and p. 86; Cat. 35 checks Gain / Law 1 / Law 2 as in the 360 manual (p. 67); all values in this cell [ed-361-manual] | Fig. 4.3 as in the 360 manual, p. 82 |
| `src-361-manual-jl11201` | yes: p. 75 (ADC 441, serial 15000 upwards, 300 dpi, title block and legible log) and p. 91 (AOC441/3, 300 dpi); block diagram AOB 441, p. 62 | p. 75: Issues 1-11 (table above); p. 91: Issues 1-4 | yes; p. 75's compressor sections are faded and partly illegible | not read (image-only scan; same manual layout as `src-361-manual` as far as the drawing pages were compared) | not read | not read |
| `src-365-manual` | no | n/a; the frame's own drawing change note cites AOC 9105 issues 1 and 2 (recorded in `sources.md`) | no Cat. 22 values | calibration may be done with a Cat. 22 or a Cat. 280 fitted (PDF p. 26) [`host-365`] | not read | none found |
| `src-cat280-manual` | no | n/a | no | notes on Cat. 22 alignment relative to the Cat. 280 (PDF p. 18), not read in detail | n/a | none found for the Cat. 22 |
| `src-363-manual` | no; the 363 takes Cat. 300/350 modules and not the Cat. 22 (PDF p. 7) | n/a | no | n/a | n/a | none |
| `src-422-manual` | no | n/a | no | n/a | n/a | the reprinted B-type and SR papers (PDF pp. 35-51) carry B-type and SR curves only; none is a Cat. 22 curve |
| `src-a301-manual` | no; A301 module schematics only | n/a | A301 values only | A301 | A301 | not read for curves |
| `src-a301-wintro` | no; photographs of A301 module schematics (power supply, amplifier, compressor, control modules) | n/a | A301 only | n/a | n/a | none |
| `src-dolby-chronology` | no | n/a | no | n/a | n/a | none; host dates used in `revisions.md` |

Text-only scans: `src-361-manual-jl11201` and `src-a301-wintro` have no text layer, so they
were read by eye on the drawing pages only.

## Limits of this reading

- No full per-part transcription was made; the values above are those the questions needed
  and the band-to-band differences. A full transcription belongs to the later transcription
  work, against the 300 dpi sheets (`src-loc-cat22-schematic`, `src-361-manual-jl11201` pp.
  75 and 91).
- Not read part by part: the Dolby tone oscillator, line amplifier, power supply and the
  compressor feedback network (Rn39/Rn40, Dn06-Dn08). They are drawn with values.
- The 150 dpi copies in `src-360-manual` and `src-361-manual` were used only to identify
  sheets and logs; values were not read from them.
