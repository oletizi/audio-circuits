# Revisions

Task 4 of the CAT22 source search. One row per known revision of the Cat. No. 22 module
(drawing issues, serial-number changes) and of the host units that carry it. Task 6 builds
card-and-host pairings from this table.

Status as of 2026-12-09, compiled by the Task 4 agent from the private copies listed in
`sources.md`. Page numbers are PDF page indexes of the held files; grid squares and the
reading of each drawing are explained in `manuals.md`. Every row is Documented unless the
row says otherwise.

## Revision ids

- `cat22-adc441-iN`: issue N of the circuit drawing ADC 441 ("Serial No. 15000 upwards";
  the prefix also reads as AOC 441, see `manuals.md`).
- `cat22-aoc441-3-iN`: issue N of the test-point drawing AOC441/3, the sheet held by the
  Library of Congress.
- `cat22-sn-N`: a module change tied to a serial number by a manual.
- `host-<model>[-<change>]`: a host unit, or a change within one.

- `ed-<manual>`: the edition of a held manual, for values and statements taken from the
  manual's text rather than from a circuit sheet (section "Documentation editions" below).

Every value recorded elsewhere in `docs/cat22/` names its revision:

- a value read off the LoC sheet (`src-loc-cat22-schematic`) belongs to
  `cat22-aoc441-3-i4`; this is the default in `manuals.md` for values with a grid square;
- a value read off the serial-15000 sheet (`src-361-manual-jl11201` p. 75) belongs to
  `cat22-adc441-i11`, and `manuals.md` says so where it is used;
- a value or statement from a manual's text (reference levels, the 34 kHz input low-pass,
  the band edges, the Cat. 35 test levels, the serial-number notes, and the like) belongs to
  that manual's edition and is tagged in place in `manuals.md` as `[ed-360-manual]`,
  `[ed-361-manual]` or `[ed-361-manual-jl11201]`. It is not attributed to a circuit-sheet
  issue;
- a value from a magazine article on the A301 belongs to `host-a301`;
- `patents.md` values belong to the patents' embodiments and to no Cat. 22 revision.

## Cat. No. 22 module

| revision id | evidence (source id, page) | differences known |
| --- | --- | --- |
| cat22-adc441-i1 | `src-361-manual-jl11201` p. 75, margin log: Issue 1, 21/1/71 | none recorded; the log gives the date only |
| cat22-adc441-i2 | same, Issue 2, 23/2/71 | none recorded |
| cat22-adc441-i3 | same, Issue 3, 10/3/71 | none recorded |
| cat22-adc441-i4 | same, Issue 4, 13/4/71 (or 15/4/71) | none recorded |
| cat22-adc441-i5 | same, Issue 5, 21/10/71 (faint) | none recorded |
| cat22-adc441-i6 | same, Issue 6, 12/4/72 | none recorded |
| cat22-adc441-i7 | same, Issue 7, 24.10.72 | none recorded |
| cat22-adc441-i8 | same, Issue 8, 11/3/74 | none recorded |
| cat22-adc441-i9 | same, Issue 9, 26/6/74 | none recorded; same date as `cat22-aoc441-3-i3` |
| cat22-adc441-i10 | same, Issue 10, 9-1-75, change no. 389 | the note gives old values: C180 was 0.01 ±2%; C802 and C803 were ±10%; C5?0 (C530 or C580) was ±2%; R6?8 (read R648; R608 is nearest) was 1.2K. New values on the Issue 11 sheet: C180 0.01 ±1%, C802 and C803 0.01 ±1%, C530 1500pF ±1%, R608 4.7K (`manuals.md`) |
| cat22-adc441-i11 | same, Issue 11, 27.10.76. Sheet drawn at this issue: `src-361-manual-jl11201` p. 75 (300 dpi); also `src-360-manual` p. 49 and `src-361-manual` p. 58 (150 dpi) | none recorded in the log; same date as `cat22-aoc441-3-i4` |
| cat22-aoc441-3-i1 | `src-loc-cat22-schematic` p. 1, margin log: Issue 1, date not legible | none recorded |
| cat22-aoc441-3-i2 | same, Issue 2, date not reliably legible (possibly 10/8/7?) | none recorded |
| cat22-aoc441-3-i3 | same, Issue 3, 26/6/74 | none recorded |
| cat22-aoc441-3-i4 | same, Issue 4, 27/10/76. Sheet drawn at this issue: `src-loc-cat22-schematic` p. 1 and `src-361-manual-jl11201` p. 91 (300 dpi); `src-360-manual` p. 64 and `src-361-manual` p. 88 (150 dpi) | Against `cat22-adc441-i11`: C180 and C530 carry ±2% marks (the pre-Issue-10 tolerances) where ADC 441 has ±1%; C802, C803 and R608 agree with ADC 441. The band filter values and the four mixing resistors compared agree (`manuals.md`). A full comparison was not made |
| cat22-sn-1500 | `src-360-manual` p. 61 [ed-360-manual] and `src-361-manual` p. 70 [ed-361-manual] (voltage tables, note 1) | modules before serial no. 1500 have a looser tolerance (±2 V) on the DC voltage at the Qn00 emitters (test points 76, 49, 30, 12) |
| cat22-sn-2400 | `src-360-manual` p. 56 (printed 12.3) [ed-360-manual] | modules above serial no. 2400 have an epoxy covering over the top-side printed tracks; no circuit change is stated |
| cat22-sn-15000 | `src-361-manual-jl11201` p. 75 title block ("Serial No. 15000 upwards"); `src-360-manual` p. 49 reads 15000 or 15009 at 150 dpi | the ADC 441 drawing applies from module serial no. 15000. No drawing for modules below 15000 has been found, and what differs below that serial is unknown |

What is not known: the circuit differences behind every issue except Issue 10 of ADC 441;
the dates of AOC441/3 Issues 1 and 2; which module serial numbers correspond to which
issue; whether the "/3" in AOC441/3 is an issue, a sheet number or something else.

## Documentation editions

| revision id | evidence (source id, page) | differences known |
| --- | --- | --- |
| ed-360-manual | `src-360-manual`, the Model 360 instruction manual as held. Edition date not printed in what was read; no earlier than October 1976, because its Cat. 22 drawings carry the AOC441/3 log to Issue 4 (27/10/76, p. 64) and an eleven-entry ADC 441 log (p. 49; dates not legible at 150 dpi, the eleventh dated 27.10.76 on the 300 dpi copy, `src-361-manual-jl11201` p. 75) | Its Cat. 22 text (circuit description, calibration, test levels) is not tied to a drawing issue and may predate the drawings bound with it. Bound drawings: `cat22-adc441-i11`, `cat22-aoc441-3-i4` |
| ed-361-manual | `src-361-manual`, the Model 361 instruction manual as held. No earlier than October 1976 on the same grounds (pp. 58, 88); its interface drawing carries the mark "L77/20" (p. 40); its calibration section refers to pre-1975 procedures (p. 16) | As `ed-360-manual`. Its Cat. 22 circuit-description and test text matches the 360 manual's where compared (band filters pp. 53-54; Cat. 35 levels p. 67) |
| ed-361-manual-jl11201 | `src-361-manual-jl11201`, a second scan of a Model 361 manual (archive.org JL11201). No earlier than October 1976 (p. 75 log ends 27.10.76) | Same drawing pages as `ed-361-manual` where compared (pp. 62, 75, 91); its text pages were not read. Whether it is the same edition as `ed-361-manual` is not established |

## Host units

| revision id | evidence (source id, page) | differences known |
| --- | --- | --- |
| host-a301 | `src-a301-manual`; `src-dolby-chronology` p. 4 (first production units delivered April 1966) | Not a Cat. 22 host. The predecessor A-type unit with separate amplifier, control and compressor modules (`src-audio-1968-dolby`, July 1968). Listed because `src-gs-stretch-mod` compares the Cat. 22 modification with pulling A301 compressor cards |
| host-360 | `src-360-manual`; `src-dolby-chronology` p. 4 (360 Series launched September 1970, with characteristics stated to be identical to the A301) | single-channel frame, record or playback; carries one Cat. 22 |
| host-360-sn450 | `src-360-manual` p. 32 | below serial no. 360-00450 the damping resistor R1 for the input transformer was on the transformer tagstrip, later on the circuit board; no change in function stated |
| host-361 | `src-361-manual`; `src-dolby-chronology` p. 4 (photograph caption of Model 361s in a multitrack installation, in the 1970 column) | single-channel frame with relay record/play switching; carries one Cat. 22 |
| host-361-sn1600 | `src-361-manual` p. 32 | below serial no. 361-01600, R1 was on the transformer tagstrip; later on the circuit board |
| host-361-sn6786 | `src-361-manual` p. 40, title block of the Model 361 interface circuit, drawing AOC 369, mark "L77/20" | the interface drawing applies to serial nos. 361-06786 and following; what changed at that serial is not stated |
| host-361-cal1975 | `src-361-manual` pp. 16, 19, 23 | the manual gives new calibration procedures (conditions A, B, C) and says pre-1975 procedures remain usable for condition A. A procedure change, not a circuit change |
| host-362 | `src-cat280-manual` p. 11 | described as functioning as a dual-channel Model 361; takes the Cat. 22 (and the Cat. 280) |
| host-364 | `src-360-manual` p. 40 (printed 10.6) names the 360, 361 and 364 as units in which Output 2 feeds the line amplifier through a potentiometer; `src-dolby-chronology` p. 4 (Model 364 cinema unit, in the 1972 column) | cinema unit carrying the Cat. 22; nothing more read |
| host-m-series | `src-dolby-chronology` p. 4 (M Series multitrack A-type units introduced at the AES convention, New York, September 1972, built around the Cat. 22); `src-cat280-manual` pp. 10-11 | multitrack frame. The M-Series manual (`src-mh-series-manual`) is not held, so models (MH-16, MH-8X) and their revisions are not established |
| host-365 | `src-365-manual` PDF pp. 10, 26; "(c) 1983" | two-channel frame taking the Cat. 22 or the Cat. 280; its frame drawing AOC 9105 has issues 1 and 2 (`sources.md`) |
| host-363 | `src-363-manual` p. 7 | does not take the Cat. 22 (Cat. 300/350 modules). Listed to exclude it |

## Card issue in host unit

No source read states which Cat. 22 issue was fitted in which host unit. The manuals'
Cat. 22 sections are the same module documentation bound into each host's manual:

- `src-360-manual` and `src-361-manual` both carry the ADC 441 sheet whose log runs to
  Issue 11 (27.10.76) and the AOC441/3 sheet at Issue 4 (27/10/76). So both manuals, as
  scanned, are editions from no earlier than October 1976, and their Cat. 22 drawings
  describe `cat22-adc441-i11` / `cat22-aoc441-3-i4`. This dates the manual editions; it
  does not show that a 360 or 361 left the factory with an Issue 11 card.
- The module is a plug-in card common to the 360, 361, 362, 364, M-Series and 365 frames
  (`src-cat280-manual` pp. 10-11; `src-365-manual` p. 10). A card of any issue can sit in
  any of those frames; pairing by issue needs a dated unit, which no source here provides.
