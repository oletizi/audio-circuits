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
