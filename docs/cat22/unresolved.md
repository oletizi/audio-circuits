# Unresolved questions

Task 7 of the CAT22 source search. One entry per open technical question left by the
search, with what it blocks and what evidence would close it. `decision.md` refers to these
entries by id.

Status as of 2026-12-09, compiled by the Task 7 agent by sweeping the "unknown",
"unresolved", "not read", "not established" and "not obtained" items of every document in
`docs/cat22/`, plus three items found by the plan's reviews and recorded in the plan's
ledger but not in `docs/cat22/` (U8, U9, U20; each says so). Nothing was read afresh from
the private copies for this task. Row ids such as P1.04 are those of `coverage.md`; ".04"
means that row in every pairing.

"Blocks" names what cannot be settled while the question is open: matrix rows, operator
decisions, or later work. "Would close it" names the evidence, and its kind: **reading**
(held evidence, not yet read), **derivation** (from documented conditions), or **new
evidence** (not held). A Measured answer (from a card) is better evidence than an
Estimated one, but it does not move a matrix row to `transcribe`: the outcome rule needs
Documented or Derived (`coverage.md`, "How to read the matrices").

## Circuit values

### U1. The value of R482 (band 4 filter)

- **Question.** Both sheets read "4 75K", with a gap and no visible point. 4.75K is inferred
  and Estimated; 475K is also an E96 value (`manuals.md`, "Band filters").
- **Blocks.** Row .04 in every pairing (`synthesize`); the band 4 corner and Q, which are
  Estimated because they rest on R482; independent confirmation of the 9 kHz band edge.
- **Would close it.** New evidence: a copy of either drawing in which the point is legible
  (an unfolded original, another print) or a Dolby parts list (Documented). A measured card
  gives a Measured value, which leaves row .04 `synthesize`. Or an operator classification:
  whether the band-edge argument alone can class it Derived is the operator's call.

### U2. The values of the compressor AOT parts

- **Question.** Rn01, Rn02, Rn11, Rn12 and Rn17 are adjusted on test in every band and carry
  no value by design (`manuals.md`, "Compressors"). R317 is band 3's Rn17.
- **Blocks.** Rows .05-.08 and .16 in every pairing.
- **Would close it.** Derivation: values that meet the Cat. 35 test levels at each
  compressor output, once the test conditions are read (U4). Such a value is a
  design-centre value; any one unit's differed by selection. Otherwise new evidence: a
  Dolby test specification (Documented), or measured cards (one unit's values each;
  Measured, so the rows stay `synthesize`).
- **Status after the P1 transcription (Task 4): still open; now derivable.** The 20 AOT
  parts are carried as `{ aot: true }` (`AOT_DESIGNATORS`, `circuits/cat22/sheet/
  compressors.ts`), topology Documented. The Cat. 35 conditions they would be derived from
  are now read (U4), with one discrepancy between two copies in the same manual.
- **Status after the fitting plan (Task 3): values fitted, Estimated, design-centre.**
  - `circuits/cat22/fitted-values.ts` (`CAT22_FITTED_VALUES`) carries all 20 values,
    Estimated. They are fitted to the Cat. 35 levels by the p. 57 procedure, jointly with a
    shared SPF321_SHUNT, through models that include Estimated devices.
  - They are design-centre values for the simulation, rounded to 3 significant figures, not
    any card's.
  - Bands 1, 3 and 4 land inside every printed range. Band 2's values are its best
    candidate and miss the AC ranges (Gain and Law 1 low, Law 2 high), so the gate is red for
    band 2 (`fitting.md`, "The fit record").
  - Only the parallel equivalents are determined. Rn01 and Rn02 are in parallel, and so are
    Rn11 and Rn12; Cat. 35 fixes Rn01‖Rn02, Rn11‖Rn12 and Rn17 per band, not how each pair
    splits. The split carried is arbitrary: R111 7.82M and R411 7.63M are one such split, not
    a value near a bound (`fitting.md`, "Result and the values that ship").
  - Still open: the derivation from the card's own selection, and measured or Documented
    values.

### U3. Which block each compressor AOT part sits in

- **Question.** The LoC sheet draws every compressor part, but the stage-by-stage reading
  that assigns parts to gain-element, detector, rectifier and limiter was not done. R117 is
  partly placed, as setting the overall compressor gain, p. 45 [ed-360-manual]. Cn06 and
  Cn07 differ by band but are not assigned to a stage (`manuals.md`, "Compressors";
  `coverage.md`, "How to read the matrices").
- **Blocks.** Rows .05-.08 in P1, P2 and P5: a row that holds no AOT part could move to
  `transcribe`.
- **Would close it.** Reading: a stage-by-stage reading of the four compressors on
  `src-loc-cat22-schematic` at 300 dpi, checked against the AOB 441 stage names.
- **Status after the P1 transcription (Task 4): closed by reading.** Every compressor part
  is assigned a block, in its role (`transcription.md`, "Compressors", "Vocabulary
  blocks"). All five AOT parts of each band (Rn01, Rn02: the attenuator reference bias;
  Rn11, Rn12: the second FET's gate divider; Rn17: the make-up amplifier's gain) sit in the
  gain element; the detector, rectifier and limiter hold none. Cn06 is the control line's
  integrating capacitor (rectifier); Cn07 is the detector input coupling. Placing the
  make-up amplifier and Rn11/Rn12 in the gain element is a judgement, recorded there.

### U4. The input conditions of the Cat. 35 Law 1 and Law 2 tests

- **Question.** The compressor-output levels are documented (Gain 16-18 mV, Law 1 55-65 mV,
  Law 2 67-77 mV), but the input levels behind Law 1 and Law 2 were not read: the
  describing page, `src-360-manual` p. 57, is poorly scanned (`published-curves.md`,
  "Found but not rows").
- **Blocks.** The derivation in U2; use of the Cat. 35 levels as fitting or check data.
- **Would close it.** Reading: the 361 manual's equivalent of 360 p. 57 (its Cat. 35
  levels are on `src-361-manual` p. 67) and `src-361-manual-jl11201`'s text pages. If no
  copy is legible, new evidence: a better scan, or the Cat. 35 test set's documentation.
- **Status after the P1 transcription (Task 4): read; one discrepancy open.** The image of
  `src-360-manual` p. 57 is legible at 300 dpi (only its text layer is garbled): an 850 Hz
  sine from the module oscillator, attenuated to 2, 10 and 50 mV for Gain, Law 1 and Law 2,
  into pins F, J, M, S; outputs at pins B, H, L, R (pp. 57-58, 42-43) [ed-360-manual]. The
  Cat. 35 operating instructions in the same manual (p. 68) give Law 2 as 40 mV and Law 1
  out as 55-63 mV. RMS or not, and the test set's source impedance, are not stated. Detail:
  `published-curves.md`, "Found but not rows". `decision.md` item 3: branch (a).

### U5. How the compressor FETs were selected

- **Question.** The SPF321 compressor FETs are selected at the factory, p. 56
  [ed-360-manual]; the criterion is not recorded. The 361 manual's equivalent page was not
  checked (`manuals.md`, "Per-manual findings"; `coverage.md`, P2.05).
- **Blocks.** Rows P1.05 and P3.05 (the pairings that count the 360 manual's statement);
  the gain-element model in any simulation (pinch-off and on
  resistance spread).
- **Would close it.** Reading of the 361 manual's equivalent page; new evidence: a Dolby
  selection specification (Documented). SPF321 type data or measurement of FETs from cards
  inform a simulation model, but do not say which FETs Dolby kept, and Measured values leave
  the row `synthesize`.
- **Status after the fitting plan (Task 3): the FET parameters fitted, shared; the selection
  criterion still unknown.**
  - SPF321_SHUNT's VTO -3 V and BETA 1.11e-4 are fitted jointly with the AOT values to the
    Cat. 35 levels, one set for all four bands (operator decision 2).
  - The set is a grid point (VTO -3 V, IDSS 1 mA) over the 2N5457 basis's bounds
    (`fitting.md`, "Grid table"). Estimated.
  - The fit says nothing about which FETs Dolby kept. No point of the 18-point grid, at 100
    evaluations per point, made all four bands feasible (`fit-convergence.md`); a per-band
    FET spread, as selection would give, is one candidate reason, and it is not tested.
  - Shared-FET feasibility is shown off the fit's grid: at VTO -3 V, IDSS 1.5 mA, all four
    bands are feasible (`band2-evidence.md`). No fitted value has changed.
  - The chosen point sits on the grid's IDSS edge (1 mA, the 2N5457 datasheet minimum), and
    the best found for bands 1, 3 and 4 improves as IDSS falls (within 100 evaluations per
    point). Band 2's two gain-law knobs (R211‖R212, R217)
    are at their effective stops there (`fitting.md`, "Band 2").

### U6. The value of R502 (input amplifier)

- **Question.** R502 has no value printed on the LoC sheet (`manuals.md`, "What the sheet
  draws"). Whether p. 75 or p. 91 prints one is not recorded; its role in the input
  amplifier was not recorded.
- **Blocks.** Rows P1.10, P2.10, P5.10.
- **Would close it.** Reading of `src-361-manual-jl11201` p. 75 (a different drawing) and
  p. 91. Failing that, derivation, if its role lets a documented level fix it, or new
  evidence.
- **Status after the P1 transcription (Task 3): still open; outcome (c).** Read at 300 dpi:
  no copy of AOC441/3 prints a value (LoC sheet D14; `src-361-manual-jl11201` p. 91;
  `src-360-manual` p. 64), so step (a) did not settle it for P1. Only the different drawing
  ADC 441 prints one, **22K** (`src-361-manual-jl11201` p. 75; also `src-360-manual`
  p. 49). Per `coverage.md`'s per-revision rule that is not evidence for P1, so R502 is
  recorded `{ unprinted: true }` (`circuits/cat22/sheet/io-and-filters.ts`), with 22K noted
  as the basis for any Estimated value supplied later. ADC 441 also differs from AOC441/3
  in the same block (R506 2.74K against 1K, R507 12.1K against 6.65K). Step (b) cannot
  settle it: R502 is Q500's series base resistor, and it does not set the stage gain. It
  does set the input RF pole with C501 and carries Q500's base bias current. Task 6 checks
  it affects: the input two-pole stage, the band 1/3/4 responses driven at the card input,
  and the operating point. The band-split residual is not affected. Detail:
  `transcription.md`, "R502 (U6)".

### U7. The value of R583 (meter amplifier)

- **Question.** R583 is AOT, selected at manufacture so that Dolby Level gives 1.85 V on
  pin 2, p. 41 [ed-360-manual] (`manuals.md`, "Per-manual findings"). That target is cited
  from the 360 manual only.
- **Blocks.** Row .11 in every pairing.
- **Would close it.** Derivation: read the meter amplifier and solve for the documented
  target (P1, P3). For P2 and P4, reading of the 361 manual's equivalent statement first.
  P5 and P6 have no host text that gives a target.
- **Status after the P1 transcription (Task 5): derived for P1 (Derived, not provisional);
  one DC cross-check disagrees.** The meter amplifier is read (`transcription-outputs.md`):
  a linear feedback pair, gain about 1 + R585 / (R586 || R583), no rectifier on the card.
  The convention is an AC one: the Cat. 35 test set feeds the module oscillator's 850 Hz
  sine into pin 10, reads 290-310 mV at tp33 and 1.8-1.9 V a.c. on pin 2 (pp. 41, 57, 60,
  68) [ed-360-manual]; `R583_CHECK` records it with `analysis: "ac"`. Derived design-centre
  value **344 ohm** (333-351 ohm over the transistor gains assumed; 360 ohm with infinite
  loop gain); assumptions in `transcription.md`, "R583 (U7)". The same model puts tp63 at
  about 11.5 V DC against the manual's 10.5 V (p. 60); not resolved. The test set's input
  impedance and detector law are not stated. Still open for P2-P4 as above.

### U8. Whether R816 is AOT

- **Question.** The plan's Task 4 review reported R816 marked AOT on the LoC sheet; the AOT
  list in `manuals.md` ("What the sheet draws") omits it. Not re-read from the source for
  this record (unverified). Recorded in the plan's ledger,
  not in `docs/cat22/`.
- **Blocks.** Row .11 (calibration) in P1, P2 and P5, if R816 is in the oscillator or meter
  amplifier; otherwise the block it sits in.
- **Would close it.** Reading: re-read R816 on `src-loc-cat22-schematic`.
- **Status after the P1 transcription (Task 4): closed by reading. R816 is printed "AOT"**
  (LoC sheet F2, vertical print beside R815 680, in parallel with it from the tone
  multivibrator's emitter line to ground; read at 2x). It is in the Dolby tone oscillator,
  which the P1 plan does not carry (Dolby Tone modelled as off), so it is not in
  `AOT_DESIGNATORS`; for row .11 it matters only if the oscillator is ever modelled. An OCR sweep of the whole sheet for "AOT" found no other AOT print
  besides the 20 compressor parts and R583 (`transcription.md`, "AOT parts and R816").

### U9. The duplicate designator R831 on the Dolby tone oscillator

- **Question.** The plan's Task 4 review reported that the LoC sheet's oscillator carries the
  designator R831 twice, with values 2.2K and 33K. Which part is R831, and what the other
  is, is not established. Not re-read from the source for this record (unverified).
  Recorded in the plan's ledger, not in `docs/cat22/`.
- **Blocks.** A transcription of the calibration block (rows .11 in P1, P2, P5): two parts
  cannot share a reference designator in a KiCad schematic.
- **Would close it.** Reading: the same area on `src-361-manual-jl11201` p. 91 and on p. 75.
  If every copy has the duplicate, a transcription records it as drawn, with a
  disambiguating suffix and a note, and new evidence (a parts list, a card's silkscreen)
  settles it.
- **Status after the P1 transcription (Task 5): not needed for P1.** The oscillator is not
  carried (Dolby Tone modelled as off); R831 and the second print `?G4-1` are both in
  `NOT_CARRIED` (`circuits/cat22/sheet/exclusions.ts`). Still open if the oscillator is ever
  modelled.

### U10. Blocks drawn but not read part by part

- **Question.** Not read part by part on the LoC sheet: the Dolby tone oscillator, the line
  amplifier, the power supply, and the compressor feedback network around Qn01-Qn03
  (Rn39/Rn40, Dn04-Dn08). Whether that feedback arrangement is the one of US 3,818,244 is
  not settled (`manuals.md`, "What else the drawing settles", "Limits of this reading").
  The types of Q280-Q282 are drawn but not recorded (`coverage.md`, P1.02).
- **Blocks.** The completeness caveat on every AOC441/3 `transcribe` row: a full
  transcription that finds an unvalued part moves that row to `synthesize`
  (`coverage.md`, "How to read the matrices"); the gain-element model.
- **Would close it.** Reading: a full per-part transcription of `src-loc-cat22-schematic`.
- **Status after the P1 transcription (Tasks 3-5): closed for the carried blocks.** Every
  region is read part by part except the Dolby tone oscillator, which is not carried
  (`transcription-outputs.md`); the compressor feedback network is read (`transcription.md`,
  "Compressors"). Unvalued or estimated parts found: R502, R583, `?M9-1` (no type printed)
  and R612 (Estimated), in the estimated list of `transcription.md`.

## The summing node and the studio trick

### U11. R537's far end, and the exact band 3/4 rise

- **Question.** R537 47K at the clipper node is drawn, but where its other end goes was not
  traced (`modification.md`, "Nets"). The lift's band 3/4 rise is Derived only under stated
  assumptions (+4.9 to +5.2 dB midband; about +3.7 dB at 20 kHz with C530), without Q530's
  input or the R537 path.
- **Blocks.** The exact value of the studio-trick rise; the reference values for the
  Classic Studio Trick preset.
- **Would close it.** Reading (trace R537), then Simulated (a simulation of the addition
  stage with Q530) or Measured (a card).
- **Status after the P1 transcription (Task 5): R537 traced; the rise still open.** R537
  runs from the clipper node (tp58) to Q531's collector (test point 60), the inverting stage
  that Q530's emitter drives through R531; with D531/D532 across it and C531-C532 back to
  the common line, it closes a feedback loop around the summing node
  (`transcription-outputs.md`, "Noise reduction signals addition stage"). The rise now
  needs a simulation of that loop.

### U12. Which issue the LoC sheet draws, and what differs between the two drawings

- **Question.** AOC441/3 Issue 4 and ADC 441 Issue 11 share a date (27/10/76) but differ in
  C180's and C530's tolerance marks (±2% on AOC441/3, the pre-Issue-10 values; ±1% on
  ADC 441). A full part-by-part comparison was not made. Also open: what "/3" means;
  whether Dolby used both prefixes AOC and ADC or one scan misleads; which serial range
  AOC441/3 describes; and which parts the Issue 10 note means by "C5?0" and "R6?8"
  (`manuals.md`, "Drawing number", "Which issue"; `revisions.md`).
- **Blocks.** Decision 1, as an informed choice between the cards; any claim that a
  transcription of AOC441/3 describes a particular production state.
- **Would close it.** Reading: a full comparison of `src-loc-cat22-schematic` with p. 75
  where p. 75 is legible. New evidence: a Dolby drawing register or change notes.

### U13. The ADC 441 compressor sections

- **Question.** On p. 75 the compressor sections are faded and partly illegible; the
  150 dpi copies were not used for values (`manuals.md`, "Which issue").
- **Blocks.** Rows .05-.08 and .16 in P3, P4 and P6.
- **Would close it.** New evidence: a better copy of ADC 441 (U24 lists the login-gated
  copies). A measured card of serial 15000 or above gives Measured values, which leave the
  rows `synthesize`. A legible copy still leaves the AOT parts under U2.

### U14. The jumper variant's lifted end

- **Question.** In the jumper variant, R109 and R209 are lifted and wired to R186 and R289.
  Which end is lifted is not stated by any source, so the change is one of two Derived
  cases: (a) the compressor-side end, so bands 1 and 2 enter the sum linearly; or (b) the
  common-line end, so the sum loses bands 1 and 2 and each compressor output is tied to its
  own filter output (`modification.md`, "Per physical change"). The photograph's clue (the
  unlifted upper leads sit beside addition-stage parts) is not established. The R186
  landing in the photograph is legible but less certain.
- **Blocks.** Rows .14 and .15 in every pairing; any preset based on the jumper variant.
- **Would close it.** New evidence: a modified card traced, a clearer photograph, the
  Flooge photo post (not found), or the foxrun notes file (U25). These settle which case
  applies; the rows stay `synthesize` while the change itself is Estimated (U16). Eckstein's audio
  comparison of the two variants (the foxrun zip, not fetched) would be behavioural
  evidence, not circuit evidence.

### U15. The ADC 441 sheet read block by block

- **Question.** From p. 75, `docs/cat22/` records only the issue log and spot values. No
  block was read for topology, and the modification nets were not traced on it
  (`coverage.md`, P3).
- **Blocks.** Rows .01-.04, .09-.11, .12-.15 and .17-.20 in P3, P4 and P6.
- **Would close it.** Reading: a block-level reading of `src-361-manual-jl11201` p. 75 at
  300 dpi. It can move non-compressor rows to `transcribe` where every part is legible; it
  does not move R482 (U1), R583 (U7) or the modification changes (U16).

### U16. Which modification was the historical studio trick

- **Question.** All 54 accounts are Estimated; none is a service document or a patent.
  The best-supported variant is the lift of one lead each of R109 and R209 with no links
  (`modification.md`, "What this does and does not establish"). Two accounts say there is
  more to it than clipping two resistors (M39, M40). Which drawing issue the photographed
  boards (marked "A2PM 441") were built to is not established. Sources disagree on what
  the names "Stretch" and "John Lennon" refer to (`modification.md`, "Names that
  disagree").
- **Blocks.** The change at rows .12-.20 in every pairing; whether the Classic Studio Trick
  can be a hardware-reference preset (design record §5a); preset naming. It is one of
  several items behind the decision 2 trigger, not the only one: clearing the trigger would
  need a Dolby document settling every change point in .12-.20, **and** R482 Documented or
  Derived (U1), the compressor AOT values Derived (U2; in P1 and P3 also the FET selection
  criterion, U5), R502 and R583 established (U6, U7), pins M and S traced (U18), and, for
  P3, P4 and P6, p. 75 read block by block with legible compressor sections (U13, U15). A
  Dolby document alone does not clear it (`decision.md`, "What this means for decision
  2").
- **Would close it.** The change at rows .12-.20 moves from Estimated only with a Dolby
  document (or a patent) that settles it at every point in those rows. A Dolby
  document for one variant leaves the other variants' change-point rows Estimated. A
  historical modified card traced gives a Measured account for that card, and the
  unobtained accounts in U25 add accounts; neither moves the rows to `transcribe`.

### U17. What the host frames connect to the band pins

- **Question.** What a 360, 361 or 365 frame connects to edge pins F and J is not
  established, so the tape-over-pins variant cannot be traced. The pin F link's DC effect
  and the popping one poster reports were not explained (`modification.md`, "Per physical
  change"). The frame circuits were not read: the 361 interface drawing AOC 369
  (`src-361-manual` p. 40), the 365 frame drawing AOC 9105, and any 360 frame drawing
  (`coverage.md`, host-side notes).
- **Blocks.** Rows .17 and .18 in every pairing; the tape variant's effect.
- **Would close it.** Reading of `src-361-manual` p. 40 and the 360 and 365 manuals' frame
  drawings; then derivation.

### U18. Pins M and S, and pin J's source impedance

- **Question.** Pins M ("B3 In") and S ("B4 In") were not traced; pin J's source impedance
  was not derived (`modification.md`, "Nets").
- **Blocks.** Rows .19 and .20 (stock topology) and .18 in every pairing; whether a resistor
  from pin M or S to ground touches shared circuitry.
- **Would close it.** Reading of `src-loc-cat22-schematic` (and of p. 75 for P3, P4, P6);
  derivation for pin J. The rows stay `synthesize` under U16 either way.

## Revisions and editions

### U19. Which card issue sat in which host, and what each issue changed

- **Question.** No source pairs a card issue with a host unit (`revisions.md`, "Card issue
  in host unit"). Also unknown: the circuit differences behind every ADC 441 issue except
  Issue 10; the dates of AOC441/3 Issues 1 and 2; which module serial numbers correspond to
  which issue; and what the circuit was below serial 15000 (`revisions.md`).
- **Blocks.** An evidence-based (rather than candidate) decision 1; any claim about the
  circuit of a card made before October 1976.
- **Would close it.** New evidence: a dated host unit with its card's serial and issue,
  Dolby production records, or earlier-issue drawings.

### U20. Whether the host-361 evidence shows band 3 feeding the band 2 subtraction

- **Question.** P4.02 and P6.02 are `unknown` because that pairing's own evidence shows no
  connection from band 3 into band 2; the subtraction text is cited from the 360 manual
  only. The plan's Task 4 review reported that the AOB 441 block diagram
  (`src-361-manual-jl11201` p. 62) labels band 2 with an adder at Q282 and a subtractor at
  Q280/Q281. Not re-read from the source for this record (unverified). That label is
  recorded in the plan's ledger, not in `docs/cat22/`.
- **Blocks.** Trick-relevance of P4.02 (and, with the 361 manual's text, of P4.01, .09-.11
  and P2.11).
- **Would close it.** Reading of the AOB 441 labels and of the 361 manual's band 2 text
  (`src-361-manual` pp. 53-54).

### U21. Whether the two 361 manual scans are the same edition

- **Question.** `src-361-manual-jl11201` has the same drawing pages as `src-361-manual`
  where compared; its text pages were not read, so whether it is the same edition is not
  established (`revisions.md`, "Documentation editions").
- **Blocks.** Whether `[ed-361-manual]` and `[ed-361-manual-jl11201]` statements are one
  witness or two.
- **Would close it.** Reading: compare the text pages.

### U22. The 361 manual's equivalents of the 360 manual's text

- **Question.** Several statements are cited from the 360 manual only, and the 361
  manual's equivalent pages were not checked: factory selection of FETs and AOT parts
  (360 p. 56), R117 (p. 45), D530 and the limiter roles (p. 47), the R583 meter target
  (p. 41), the record routing and Q540 addition (pp. 39-40), the 34 kHz input low-pass
  (p. 39) (`coverage.md`, P2 and P4 "Note, not counted" cells).
- **Blocks.** In P2 and P4: trick-relevance of the `unknown` rows, the R583 derivation (U7),
  and the FET-selection driver (U5).
- **Would close it.** Reading of `src-361-manual` pp. 46-57 and its Cat. 22 service pages, and the text pages of
  `src-361-manual-jl11201`.

## Published curves

### U23. No frequency-response, phase or timing curve

- **Question.** All 4 distinct curves found are static-gain sketches; only one is
  digitizable, and none is a Cat. 22 measurement (`published-curves.md`). The A301's record
  boost is given only in words. The design record makes direct-path vs correction-path
  phase an acceptance criterion, and no published phase data was found.
- **Blocks.** Decision 3 having anything to hold out; any independent check of frequency
  response, phase or timing.
- **Would close it.** New evidence: the 1967 JAES paper (U24), other Dolby papers, or
  measurements of a unit. Otherwise the validation report says no independent check exists
  (design record §4).

## Sources not obtained

### U24. Paywalled and login-gated sources

- **Question.** What these hold (`sources.md`):
  - `src-jaes-1967-dolby` (R. M. Dolby, JAES 1967): paywalled; may hold response curves.
  - `src-groupdiy-dolby-docs`: a 361 manual and an A301 manual as GroupDIY attachments
    (login); possibly copies already held, possibly a better ADC 441 copy (U13).
  - `src-mh-series-manual`: the M-Series manual (login); it may bind a Cat. 22 drawing and
    is the host-m-series evidence.
  - `src-cat43-docs`: Cat. 43 instructions and block diagram (login); edge-connector
    context.
  - `src-363-manual-groupdiy` (login): Cat. 300, not the Cat. 22.
  - `src-a301-revisions-groupdiy` attachment (no permission): A301, not the Cat. 22.
- **Blocks.** U13, U19, U23; "keep searching" under decision 2.
- **Would close it.** The operator's login or purchase. Agents cannot obtain these.

### U25. Dead links and unobtained accounts

- **Question.** What these held (`sources.md`; `modification.md`, "Accounts"):
  `src-benmook-dolbymod` (dead, no usable archive copy), `src-haima-cat22-blog` (dead),
  `src-beatbybit-cat22-zip` (a Cat. 22 scan; URL now unrelated), AudioJohn's PDF (offered
  by private message), Flooge's photo post (not found in its thread), the foxrun notes
  file (404 on Wayback) and audio zip (not fetched), the eBay listings and the Studio
  Electronics product (not read), the Sound City version of UA's "Air" mode, and Standard
  Audio's three modifications (not identified). Also the patents GB 1,279,634 and
  GB 1,438,711 (calibration oscillators): no PDF served (`patents.md`, "Not A-type, or not
  read").
- **Blocks.** U14, U16; for GB 1,438,711, any patent evidence on the calibration block.
- **Would close it.** New evidence: other archive copies, contact with the authors or
  sellers; for the GB patents, an Espacenet or UK IPO copy.

### U26. No physical card

- **Question.** The operator has no Dolby A unit (design record §3, "Constraints"). Every
  Measured answer in this list depends on one.
- **Blocks.** Measured answers to U1, U2, U5, U11, U13, U14, U16. These improve evidence
  classes; none moves a matrix row to `transcribe`.
- **Would close it.** Access to a Cat. 22 card, stock or modified.

### U27. The Library of Congress sheet's provenance

- **Question.** The forum thread that pointed to `src-loc-cat22-schematic` returned HTTP 403
  and was not read; how the sheet reached the Library of Congress is not recorded
  (`sources.md`).
- **Blocks.** Nothing in the outcomes: the sheet's title block, drawing number and log
  identify it as a Dolby drawing (`manuals.md`). It bears on how its authority is
  described.
- **Would close it.** New evidence: the LoC's own record for the file, or the forum thread.

### U28. Held but not read

- **Question.** Held in the private repository but not read for this search:
  `src-cat280-manual` PDF p. 18 (Cat. 22 alignment notes); `src-365-manual` test points;
  `src-a301-wintro` (contents not examined); `src-a301-manual` for curves
  (`manuals.md`, "Per-manual findings"; `sources.md`).
- **Blocks.** Nothing recorded; they may hold calibration context (U7) or A301 curves (U23).
- **Would close it.** Reading.

### U29. The noise-reduction signal's record-mode addition in host 361 and 365

- **Question.** The record-mode addition at Q540, by way of pin 8, an external or relay
  changeover and pin 7, is cited from the 360 manual (`manuals.md`, "Summation"). For the
  361 it rides on relay switching through the frame, and for the 365 on frame drawing
  AOC 9105; neither frame's routing was read.
- **Blocks.** The host-side path of the noise reduction signal in P2, P4, P5 and P6 (a
  host-side note in `coverage.md`, not a counted row); the encoder output as heard in
  those hosts.
- **Would close it.** Reading of the 361 interface drawing (`src-361-manual` p. 40) and the
  365 frame drawing; see U17.

## The design's "off" rule

### U30. The §5a "off" rule is not defined

**Closed 2026-12-09 by operator decision** (`decision.md`, "Operator decisions, as made",
item 5). A band is switched off by removing its Rn09 from the common summing node, and the
rule is classed Estimated. The entry below is kept as the record of the question.

- **Question.** Design record §5a says the rule for switching a band off is defined in the
  research, labelled Estimated, and applied the same way everywhere. No document in
  `docs/cat22/` defines it. Whether it mutes a band's correction signal or removes the
  band's mixing resistor Rn09 from the summing node matters: the first would miss the band
  3/4 rise the lift produces at the shared node (`modification.md`, "Per physical change";
  `decision.md`, "Studio-trick definition").
- **Blocks.** The §5a default studio trick (bands 1-2 off with the "off" rule), which the
  decision record invokes because the modification is not verified; the record's
  studio-trick recommendation; every non-reference band combination of the 16, including
  the Presence and Air presets.
- **Would close it.** A later research plan that defines the rule against the traced
  summing node, or an operator call at the go/no-go decision.

## The card model

The entries U31 onward, recorded at the final review of the P1 transcription
(2026-12-09), are in `unresolved-card-model.md`, to keep this file within its length limit.
They are numbered in the same series.
