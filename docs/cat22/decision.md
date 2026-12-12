# Decision record

Task 7 of the CAT22 source search. It closes the search with a written record for the
operator: what was found, the outcome of each candidate card-and-host pairing, the
studio-trick definition, and the three operator decisions. The record presents the
decisions; it does not make them. The outcomes it reports are the ones fixed by the design
record (Transcribe, Synthesize, or mixed per block); nothing here adds an acceptance
criterion.

Status as of 2026-12-09, compiled by the Task 7 agent from the documents in `docs/cat22/`
only. Nothing was read afresh from the private copies for this task. Every count below is
counted from `coverage.md` on that date. Open technical questions are listed in
`unresolved.md`; this record names them by id (U1 to U30).

## Operator decisions, as made (2026-12-09)

The operator adopted the controller's recommendations. These rulings supersede "Work
stops here" below, which is kept as the record of the gate.

1. **Reference pairing: P1**, card AOC441/3 Issue 4 (the LoC sheet) in a Model 360
   host. The card is the only sheet read at component level. The 360 is the only host
   whose own manual gives the R583 selection target (1.85 V on pin 2), the FET selection
   criterion, and the calibration stage's connection to the band paths (`coverage.md`,
   P1.05 and P1.11). The 361 manuals' text on the same card is used as corroborating
   notes, not counted evidence. Host differences (changeover, relay switching) lie
   outside an encoder model.
2. **Go/no-go: go.** Under the plan's rules the trigger cannot realistically clear (see
   "What this means for decision 2"), and no unit is available to measure. The release
   may claim to match published curves, not to be faithful to the CAT22 (design record
   §5). The reconstruction plan narrows the Estimated set where it can, by reading the
   Cat. 35 input conditions (U4) and deriving R583 from its target (U7).
3. **Fitting and held-out curves: option (a), conditional.** If the Cat. 35 input
   conditions can be read (U4), the compressor AOT values are fitted to the tabulated
   levels, G1-G3 are used for fitting as shape guides only, and **G4 is held out**. G4
   is an A301 overall characteristic, not a CAT22 measurement, so it checks static shape,
   not exact values. If U4 cannot be read, **option (b)** applies: the data is too sparse
   to hold any out, and the validation report says that no independent check exists
   (design record §4).
   **Branch (a) applies**: the conditions were read (850 Hz into pins F/J/M/S at 2, 10 and
   50 mV; `src-360-manual` pp. 57-58), with one open discrepancy carried into the fit: the
   same manual's p. 68 gives Law 2 as 40 mV and Law 1 output as 55-63 mV (`published-curves.md`).
4. **Studio trick: modelled as the R109/R209 lift's traced circuit change**, labelled
   "Studio trick (estimated)", with the band 3/4 rise at the shared summing node kept.
5. **The §5a "off" rule (closes U30): a band is switched off by removing its mixing
   resistor Rn09 from the common summing node at Q530's base; its compressor still runs.**
   Class: Estimated. It applies the same way to every non-reference band combination, and
   the studio trick is this rule applied to bands 1 and 2. A plain mute of the correction
   signal is not used, because it would drop the summing-node rise.

## Work stops here

**Work stops here until the operator decides.** Operator decision 2 (go/no-go) is
required: in every one of the six candidate pairings, at least one row with
`trick-relevant` = `y` or `unknown` is `synthesize` (`coverage.md`, "Summary by pairing").
Decision 1 is still open, so the trigger is read across every candidate pairing, and it
fires in all six. No transcription, synthesis, simulation or acfx work on a reconstruction
starts until the operator has made decisions 1, 2 and 3 below.

The operator decisions:

1. **Reference pairing**: which card revision in which host unit is the reference.
2. **Go/no-go**: go on to transcription and reconstruction of the selected pairing, or
   keep searching. The studio-trick default (below, "Studio-trick definition") can be
   changed at this decision.
3. **Fitting and held-out curves**: which published curves are approved for fitting and
   which are held out, or confirmation that the data is too sparse to hold any out.

**The overall outcome is the outcome of the pairing the operator selects** (decision 1),
never a blend across pairings. Until decision 1 is made there is no single overall
outcome: there are six candidate outcomes, below.

## What was found

Each source that carries evidence into the outcomes, with its authority and its revision.
"Authority" says what kind of document it is and who issued it; it is not a ranking.
Revision ids are those of `revisions.md`.

| source | authority | revision | what it supplies |
| --- | --- | --- | --- |
| `src-loc-cat22-schematic` p. 1 | A Dolby circuit drawing, "(c) Dolby Laboratories Inc 1971", hosted by the Library of Congress. The trail by which it reached the LoC was not read (the forum thread that pointed to it returned HTTP 403; `sources.md`) | `cat22-aoc441-3-i4` (drawing AOC441/3, margin log to Issue 4, 27/10/76). Some tolerance marks predate ADC 441 Issue 10 (C180, C530), so it is not an exact copy of ADC 441 Issue 11 (`manuals.md`, "Which issue the LoC sheet draws") | The whole module at component level with values, read at 300 dpi; exceptions R482 (unread value), R502 (no value printed) and the AOT parts (`manuals.md`, "What the sheet draws") |
| `src-361-manual-jl11201` p. 75 | The same Dolby drawing set, bound in a Dolby Model 361 instruction manual (archive.org scan) | `cat22-adc441-i11` (drawing ADC 441, "Serial No. 15000 upwards", Issue 11, 27.10.76) | Spot values and the issue log only; never read block by block; compressor sections faded and partly illegible (`manuals.md`, "Which issue") |
| `src-361-manual-jl11201` p. 91; `src-360-manual` pp. 49, 64; `src-361-manual` pp. 58, 88 | Further scans of the same two Dolby drawings, bound in Dolby manuals | as the drawings above | Used to identify sheets and logs; the 150 dpi copies were not used for values (`manuals.md`, "Limits of this reading") |
| `src-361-manual-jl11201` p. 62 (also `src-360-manual` p. 36, `src-361-manual` p. 45) | Dolby block diagram AOB 441 | edition tag `[ed-361-manual-jl11201]` | Compressor stage names and order; filter labels 80Hz, 3kHz, 9kHz (`manuals.md`, "Compressors") |
| `src-360-manual` (text) | Dolby Model 360 instruction manual | `ed-360-manual`, no earlier than October 1976; its text is not tied to a card issue (`revisions.md`, "Documentation editions") | Circuit description: band edges, band 2 subtraction, summation and record routing, limiter roles, reference levels, R583 meter target, factory selection of FETs and AOT parts, Cat. 35 test levels |
| `src-361-manual` (text) | Dolby Model 361 instruction manual | `ed-361-manual`, no earlier than October 1976 | Band edges, calibration conditions A/B/C, Cat. 35 test levels; matches the 360 text where compared |
| `src-365-manual` | Dolby Model 365 manual, (c) 1983 | `host-365` | No Cat. 22 drawing and no Cat. 22 values; one calibration remark (`manuals.md`, "Per-manual findings") |
| Patents (`patents.md`) | Granted patents; Documented for the patents' own embodiments, not for the Cat. 22 | no Cat. 22 revision | Block-level disclosures; component level only for path 1 gain element and rectifier, with a diode attenuator the Cat. 22 does not use (`manuals.md`, "What else the drawing settles") |
| Modification accounts (`modification.md`) | 54 accounts: 17 first-hand, 29 second-hand, 8 commercial-product claims; no service document, no patent | not tied to a drawing issue; the photographed boards are marked "A2PM 441" | Every account is Estimated (`modification.md`, "How to read this document") |
| Published curves (`published-curves.md`) | Dolby manual figures (`src-360-manual`, `src-361-manual`), R. M. Dolby's 1968 *Audio* article, J. Eargle's 1969 *Electronics World* article | `ed-360-manual`, `ed-361-manual`, `host-a301` | 10 rows, 4 distinct curves, all static-gain sketches; 1 digitizable; none a Cat. 22 measurement |

No source read states which card issue was fitted in which host unit (`revisions.md`,
"Card issue in host unit"). The pairings below are therefore candidates, not documented
combinations.

## Outcome per candidate pairing

From `coverage.md`, counted on 2026-12-09.

| pairing | card revision | host | transcribe rows | synthesize rows | trick-relevant `y`/`unknown` and `synthesize` | pairing outcome |
| --- | --- | --- | --- | --- | --- | --- |
| P1 | cat22-aoc441-3-i4 | host-360 | 4 (.01-.03, .09) | 16 | 16 (16 `y`) | mixed |
| P2 | cat22-aoc441-3-i4 | host-361 | 4 (.01-.03, .09) | 16 | 16 (15 `y`, 1 `unknown`) | mixed |
| P3 | cat22-adc441-i11 | host-360 | 0 | 20 | 20 (20 `y`) | synthesize |
| P4 | cat22-adc441-i11 | host-361 | 0 | 20 | 20 (15 `y`, 5 `unknown`) | synthesize |
| P5 | cat22-aoc441-3-i4 | host-365 | 4 (.01-.03, .09) | 16 | 16 (15 `y`, 1 `unknown`) | mixed |
| P6 | cat22-adc441-i11 | host-365 | 0 | 20 | 20 (15 `y`, 5 `unknown`) | synthesize |

Per-block outcomes. `T` = transcribe, `S` = synthesize; after the slash, trick-relevant
(`y` or `u` for `unknown`; no row in any pairing is `n`). Row numbers are those of
`coverage.md` (for example P1.04).

| row | P1 | P2 | P3 | P4 | P5 | P6 |
| --- | --- | --- | --- | --- | --- | --- |
| .01 band1-filter | T / y | T / y | S / y | S / u | T / y | S / u |
| .02 band2-derivation | T / y | T / y | S / y | S / u | T / y | S / u |
| .03 band3-filter | T / y | T / y | S / y | S / y | T / y | S / y |
| .04 band4-filter | S / y | S / y | S / y | S / y | S / y | S / y |
| .05 gain-element | S / y | S / y | S / y | S / y | S / y | S / y |
| .06 detector | S / y | S / y | S / y | S / y | S / y | S / y |
| .07 rectifier | S / y | S / y | S / y | S / y | S / y | S / y |
| .08 limiter | S / y | S / y | S / y | S / y | S / y | S / y |
| .09 summation | T / y | T / y | S / y | S / u | T / y | S / u |
| .10 io-stages | S / y | S / y | S / y | S / u | S / y | S / u |
| .11 calibration | S / y | S / u | S / y | S / u | S / u | S / u |
| .12 R109 | S / y | S / y | S / y | S / y | S / y | S / y |
| .13 R209 | S / y | S / y | S / y | S / y | S / y | S / y |
| .14 R186 | S / y | S / y | S / y | S / y | S / y | S / y |
| .15 R289 | S / y | S / y | S / y | S / y | S / y | S / y |
| .16 R317 | S / y | S / y | S / y | S / y | S / y | S / y |
| .17 pin F | S / y | S / y | S / y | S / y | S / y | S / y |
| .18 pin J | S / y | S / y | S / y | S / y | S / y | S / y |
| .19 pin M | S / y | S / y | S / y | S / y | S / y | S / y |
| .20 pin S | S / y | S / y | S / y | S / y | S / y | S / y |

The `y`/`u` split between pairings of one card differs only because of host text: the 360
manual's text shows connections to the band 3/4 paths that the 361 and 365 evidence in
`docs/cat22/` does not (`coverage.md`, "Summary by pairing").

## Why the synthesize outcomes happen, by cause

The `synthesize` rows have different causes, and each cause is moved by a different kind of
work. Some are moved by **further reading** of evidence already held in the private
repository, some by **derivation** from documented conditions, and some only by **new
evidence**. This section describes that work; none of it has been done for this record.

### Cause A: unread, but the evidence is held

The evidence for these rows sits on sheets already held at 300 dpi; it has not been read
at the level the rows need.

- **The LoC sheet's stage-by-stage placement of the compressor parts.** Every compressor
  part is drawn, but which vocabulary block (gain-element, detector, rectifier, limiter)
  each AOT part sits in was not read (`manuals.md`, "Compressors"). Rows: P1, P2 and P5,
  .05-.08, part (b) of each outcome cell. Also unread on the same sheet: the compressor
  feedback network (U10), pins M and S (rows .19, .20; U18), R537's far end (U11), the
  oscillator, line amplifier and power supply part by part (U10).
  - *What would move it:* further reading. A stage-by-stage reading of the four
    compressors on `src-loc-cat22-schematic` would place each AOT part. A row that turns out
    to hold no AOT part (`coverage.md` names the detector, rectifier and in-band limiter as
    candidates) could then move to `transcribe`. A row that holds one stays under cause B.
    Tracing pins M and S settles their stock topology, but rows .19 and .20 stay
    `synthesize` under cause C.
- **p. 75 never read block by block.** `docs/cat22/` records from the ADC 441 sheet only
  the issue log and spot values. Rows: P3, P4 and P6, .01-.03, .09-.11 (topology unread),
  .04 (alongside cause C), and .12-.15, .17-.20 (nets not traced on this sheet, alongside
  cause C). No illegibility is recorded outside the compressor sections (`coverage.md`,
  "How to read the matrices"). U15.
  - *What would move it:* further reading. A block-level reading of
    `src-361-manual-jl11201` p. 75 could move the filter, summation, io-stages and
    calibration rows to `transcribe` where every part is legible (`coverage.md`, "Summary
    by pairing"). It cannot move the compressor rows (cause D), R482 (cause C) or R583
    (cause B).
- **Host text not read.** The 361 manual's equivalents of several 360-manual statements
  were not checked: FET selection (360 p. 56), R117 (p. 45), D530 and the limiters
  (p. 47), the 1.85 V meter target (p. 41), and the record routing (pp. 39-40). The text
  pages of `src-361-manual-jl11201` were not read (U22). This is why P2.11 and P4.01,
  .02, .09-.11 are `unknown` rather than `y`, and why P2's R583 target is not recorded
  from its own host. It changes trick-relevance, not `transcribe`/`synthesize`.
  - *What would move it:* further reading of `src-361-manual` and
    `src-361-manual-jl11201` text pages.
- **R502 (io-stages, rows .10 in P1, P2, P5).** No value is printed on the LoC sheet
  (`manuals.md`, "What the sheet draws"). Whether p. 75 prints one is not recorded (U6).
  - *What would move it:* further reading of p. 75. If neither sheet prints it, it moves
    only by derivation (if its role in the input amplifier lets a documented level fix it;
    its role was not recorded) or new evidence.

### Cause B: unvalued by design

These parts carry no value on any drawing because Dolby selected them per unit at
manufacture. A transcription cannot supply a value that the drawing never had.

- **Compressor AOT parts.** Rn01, Rn02, Rn11, Rn12 and Rn17, in all four bands, are
  adjusted on test; the compressor FETs and AOT parts are selected at the factory, p. 56
  [ed-360-manual] (`manuals.md`, "Per-manual findings"). R117 sets the overall compressor
  gain, p. 45 [ed-360-manual]. Rows: every pairing, .05-.08 (on the ADC 441 sheet behind
  cause D), and .16 (R317 is band 3's Rn17). U2, U3.
  - *What would move it:* derivation, possibly. The Cat. 35 test levels at each
    compressor output are documented (Gain 16-18 mV, Law 1 55-65 mV, Law 2 67-77 mV;
    `src-360-manual` p. 61, `src-361-manual` p. 67). If the input conditions behind them
    are read, the AOT values that meet those levels could be Derived. The page that
    describes the conditions (`src-360-manual` p. 57) is poorly scanned, and the 361
    manual's equivalent was not checked (U4). A Derived value would be a design-centre
    value meeting the test; any one historical unit's value differed from it by
    selection. P5 has no host text for the conditions (`coverage.md`, P5.05).
- **The compressor FETs (P1.05 and P3.05).** SPF321 FETs are selected at the factory, and
  the selection criterion is not recorded (U5). These two pairings count the 360 manual's
  statement of it; in P2, P4, P5 and P6 it is a note, not counted.
  - *What would move it:* a Dolby selection specification would make the criterion
    Documented. SPF321 data or measurement of FETs from cards would not: data for the type
    does not say which FETs Dolby kept, and measured FETs are Measured, which does not move
    a row to `transcribe`.
- **R583 (calibration, rows .11).** Selected at manufacture for the meter gain: Dolby Level
  gives 300 mV at the reference point and 1.85 V on pin 2, p. 41 [ed-360-manual] (U7).
  - *What would move it:* derivation, in P1 and P3: read the meter amplifier and solve for
    the documented 1.85 V target (`coverage.md`, P1.11). In P2 and P4 it needs the 361
    manual's equivalent statement read first; P5 and P6 have no host target.

### Cause C: genuinely Estimated

These values or changes were looked at and could not be established from the held
evidence.

- **R482 (band 4 filter, rows .04 in every pairing).** Both sheets read "4 75K", with a gap
  and no visible point; 4.75K is inferred from where a point would sit and from the
  documented 9 kHz band edge, and is Estimated, as is the 9.58 kHz corner that rests on it
  (`manuals.md`, "Band filters"). U1.
  - *What would move it:* two routes. New evidence: a copy where the point is legible (an
    unfolded original, another print of either drawing) or a parts list would make it
    Documented. A measured card would give a Measured value: better evidence than
    Estimated, but the outcome rule needs Documented or Derived, so the rows would stay
    `synthesize`. Or an operator classification: whether the band-edge argument is enough
    to class R482 as Derived is the operator's call; this record does not change its
    class.
- **Every modification change point (rows .12-.20 in every pairing).** All 54 accounts are
  Estimated: none is a service document or a patent (`modification.md`, "Accounts"). For
  the jumper variant, which end of R109 and R209 is lifted is also unknown, so the jumper's
  effect is one of two Derived cases (U14).
  - *What would move it:* the change itself moves from Estimated only with a Dolby document
    (or a patent) that settles the change at every point in rows .12-.20. A Dolby document
    for one variant leaves the other variants' change-point rows Estimated. Such a document
    settles the change, not every gap in those rows: R317 (.16) is also a compressor AOT
    part (cause B), pins M and S (.19, .20) are not traced (U18), and in P3, P4 and P6 the
    change-point parts and nets were not read or traced on p. 75 (`coverage.md`,
    P3.12-.20). Tracing a historical modified card would make the
    change Measured for that card, which is better evidence but leaves the rows
    `synthesize`, because the outcome rule needs Documented or Derived. Further reading and
    derivation do not move these rows: the electrical effect of each change is already
    Documented or Derived on the AOC441/3 sheet once the change is given; what is Estimated
    is that the change is the one made historically.

### Cause D: genuinely illegible

- **The compressor sections of p. 75.** They are faded and partly illegible
  (`manuals.md`, "Which issue"). Rows: P3, P4 and P6, .05-.08 and .16. U13.
  - *What would move it:* new evidence: a better copy of ADC 441 (candidates in U24:
    the login-gated GroupDIY copy of the 361 manual, the M-Series manual). A measured card
    of serial 15000 or above would give Measured values, which leave the rows `synthesize`
    under the outcome rule. Even a legible copy leaves the AOT parts under cause B.
    The 150 dpi copies held are coarser and do not help.

### What this means for decision 2

- **Under the plan's rules the decision 2 trigger is effectively certain.** It fires on
  every row that is `trick-relevant` `y` or `unknown` and `synthesize`, and on a
  `synthesize` pairing outcome. Per `coverage.md` (as of 2026-12-09), clearing it in a
  pairing would need every one of these, and **a Dolby document alone does not clear it**:
  - **Rows .12-.20** (`y` in every pairing): a Dolby document (or a patent) settling the
    change at every change point (cause C). Within those rows, R317 (.16) also needs its
    AOT value Derived (cause B) and pins M and S (.19, .20) need their nodes traced (U18).
  - **Row .04** (`y` in every pairing): R482 Documented or Derived (cause C).
  - **Rows .05-.08** (`y` in every pairing): the compressor AOT values Derived (cause B,
    U2), or each row shown to hold no AOT part (U3); in P1 and P3, also the FET selection
    criterion Documented (U5).
  - **Row .10** (`y` in P1, P2, P5): R502 Documented or Derived (cause A, U6).
  - **Row .11** (`y` in P1, `unknown` in P2 and P5): R583 Documented or Derived (cause B,
    U7). In P2 and P5 the row would also stop counting if the calibration stage were shown
    independent of the band 3/4 paths (`n`); in P1, on the same card, the connection is
    shown (`coverage.md`, P1.11).
  - **P3, P4 and P6:** all 20 rows and the pairing outcome are `synthesize` (rows .01, .02
    and .09-.11 `unknown` in P4 and P6, the rest `y`). On top of the items above, p. 75
    would need reading block by block (U15), and its compressor sections need a legible
    copy of ADC 441 (cause D, U13).

  A measured card gives Measured values, which leave rows `synthesize`; further reading and
  derivation can settle some of the items above but not the change at rows .12-.20.
- **So, as the rules stand, the go/no-go is effectively a choice** between going ahead with
  an Estimated studio trick, and waiting for evidence that settles every item above: a
  Dolby document that would also have to settle the other variants' change points, plus
  the remaining values and readings.
- **Further reading and derivation change how much of the stock encoder is transcribed
  rather than reconstructed.** In P1, P2 and P5 that is the compressor rows that hold no AOT
  part, and possibly R583 and the AOT values themselves by derivation. In P3, P4 and P6 it
  is most of the non-compressor rows. In every pairing, the reading is work a transcription
  plan does anyway (`manuals.md`, "Limits of this reading").
- **New evidence is what "keep searching" would look for.** The leads the search left are
  listed in `unresolved.md` (U24-U26): sources that need a login or purchase, dead links
  with no archive copy, and physical cards. Of these, a Dolby document is the one lead that
  can settle the change at rows .12-.20, and it does not clear the trigger on its own: the
  other items listed above must be settled too. The other leads can settle some of those
  items (R482, the ADC 441 compressors) or give Measured values, but without such a Dolby
  document the trigger stays.

## Studio-trick definition

**The variant the evidence best supports: lift one lead each of R109 and R209, with no
link wires.** Class: **Estimated** (`modification.md`, "What this does and does not
establish").

- **Why this variant.** It has the most accounts: three first-hand (M4, M7, and M32, which
  does not name the resistors), the written instruction that names the parts (M1,
  `src-orchid-cat22-mod`), and agreeing second-hand and commercial descriptions (M39, M49,
  M50 "Simple"). No Dolby document describes it. Two accounts say there is more to the
  trick than clipping two resistors (M39, M40).
- **What it does on the drawing (cat22-aoc441-3-i4).** R109 and R209 are the band 1 and
  band 2 mixing resistors into the common summing node at Q530's base. Lifting either end
  of each removes bands 1 and 2 from the noise reduction signal; their compressors still
  run. Documented (nets).
- **Shared-circuitry consequence: it is not "muting bands 1 and 2".** With two of the four
  mixing resistors gone, the summing node's conductance falls, and the band 3 and band 4
  contributions each rise. Derived, in a resistive midband approximation with the
  compressor outputs taken as ideal voltage sources and the node loaded only by the four
  Rn09: **+5.2 dB**; with C531/C532 as shorts and R537's far end as AC ground, **+4.9 dB**.
  With C530 1500pF added at the node, the rise falls with frequency to about **+3.7 dB at
  20 kHz** (+4.8 dB at 9 kHz). The overshoot clipper D531/D532 sees the same rise. Q530's
  input and the R537 path are not included; **the exact value is left to Simulated or
  Measured** (`modification.md`, "Per physical change", lift row).
  *Note added 2026-12-09, after the P1 transcription:* R537's far end is now traced to
  Q531's collector (`unresolved.md`, U11). The Simulated rise at the full summing node is
  **4.43 / 4.18 / 3.41 dB at 1 / 9 / 20 kHz** (`transcription-simulated.md`, "Lift at the
  full summing node"). The text above is kept as written.
- **The other variants** (`modification.md`, "Per physical change"), each Estimated:
  - lift R109 and R209 and wire them to R186 and R289 (the jumper variant; M5, M6, M8, M14,
    M34, M43). Its effect depends on which end is lifted, which no source states (U14);
  - series potentiometers with R109 and R209 (M10);
  - switched lift / jump / stock (M9, M16);
  - a pot in series with R317 in band 3 (M11; the poster heard no difference);
  - link edge-connector pin F to pin T, ground (the Dolby Customer Support email as
    relayed, M27, and M23, which points to it; two accounts report it fails, M29, M30).
    It acts ahead of the band 1
    compressor and through the band 2 subtraction;
  - a resistor or pot from a band pin to ground (M28);
  - tape over two edge-connector pins (M31, a proposal);
  - the A301 card pull (M33; not the Cat. 22);
  - accounts with no stated change point (`coverage.md`, "Accounts with no change point").
- **How the design treats it.** The design record §5a models a combination by its actual
  circuit change only when it has a *documented* historical modification. The lift is not
  documented, so on the evidence held the modification is not verified. §5a's default then
  applies unless the operator changes it at the go/no-go decision. The default has three
  parts: bands 1-2 off, realised with the Estimated "off" rule; the label "Studio trick
  (estimated)", not presented as a hardware-reference preset; and the §7.3 requirement
  that the trick use reference parameters is not met, and the release says so. The "off"
  rule itself is not defined in `docs/cat22/`, though §5a says the research defines it
  (U30). If it were defined as muting a band's correction signal, it would miss the
  summing-node rise above. If it were defined as removing the band's Rn09 from the summing
  node, the lift is that rule applied to bands 1 and 2.
- **Recommendation (the operator decides):** at the go/no-go decision, realise the studio
  trick as the lift's traced circuit change, under the "Studio trick (estimated)" label.
  Reason: it keeps the band 3/4 rise at the shared summing node, which a muting rule would
  drop, while the label keeps the Estimated status visible.

## Operator decision 1: reference pairing

Six candidate pairings. The card evidence is shared between pairings of the same card; the
host text is not (`coverage.md`, "How to read the matrices").

| pairing | card | host | what differs | outcome |
| --- | --- | --- | --- | --- |
| P1 | AOC441/3 Issue 4 (LoC sheet, read at component level) | Model 360: single channel; external record/play changeover; input-transformer R1 moved at serial 360-00450 | Counts the 360 manual's text: factory FET selection, R117, D530 on the noise reduction signal, the R583 meter target, the record routing, the band 2 subtraction text. Its calibration row is `y` (D530 shown on the noise reduction signal). R583's selection target (1.85 V on pin 2) is in its own host's text; the derivation was not done | mixed: 4 transcribe, 16 synthesize |
| P2 | as P1 | Model 361: single channel, relay record/play switching; interface drawing AOC 369 from serial 361-06786 (not read); R1 moved at 361-01600 | Counts the 361 manuals' text: band edges, AOB 441 stage names, calibration conditions A/B/C, Cat. 35 levels. 360-only statements are notes. Calibration row `unknown`. Several accounts name a 361 host (`src-gs-361-mod`, `src-gs-361-a`, the foxrun "361_mods" folder, `src-sos-2013-bright-idea`) | mixed: 4 transcribe, 16 synthesize |
| P3 | ADC 441 Issue 11, serial 15000 upwards (p. 75: spot values only; compressors faded) | Model 360 | As P1 for host text. Card: post-Issue-10 1% tolerances on C180 and C530; no block read; compressor sections partly illegible | synthesize: 20 rows |
| P4 | as P3 | Model 361 | As P2 for host text; five rows `unknown` (.01, .02, .09-.11) | synthesize: 20 rows |
| P5 | as P1 | Model 365: two-channel frame, (c) 1983, takes the Cat. 22 or the Cat. 280; frame drawing AOC 9105 (not read) | No Cat. 22 text in the host manual beyond one calibration remark; no Cat. 35 conditions and no R583 target from its own host. Calibration row `unknown` | mixed: 4 transcribe, 16 synthesize |
| P6 | as P3 | Model 365 | As P5 for host text; five rows `unknown` | synthesize: 20 rows |

What differs between the two cards, as recorded: C180 and C530 carry ±2% marks on AOC441/3
where ADC 441 Issue 11 has ±1%; C802, C803 and R608 agree; every band-filter value and
mixing resistor compared agrees. A full part-by-part comparison was not made (U12). Which
cards AOC441/3 describes (a serial range) is not stated on it.

Revisions and hosts with no matrix, and why, are listed in `coverage.md`, "Not matrixed":
ADC 441 Issues 1-10 and AOC441/3 Issues 1-3 (no sheet held at those issues), the
serial-number notes, and hosts 362, 364 and M-Series (no manual held). The operator can ask
for any of them; each would need evidence not held.

**Recommendation (the operator decides):** the card, AOC441/3 Issue 4 (P1, P2 or P5). Reason:
it is the only sheet read at component level, and its pairings are the only ones with
`transcribe` rows. Between hosts there is no recommendation: P1 counts the most host
text, P2 is the host that several accounts of the trick name, and P5 has no Cat. 22 text
of its own. The choice turns on what the operator wants the reference to be.

## Operator decision 2: go/no-go

**Required.** The trigger (task brief Step 1): in the selected pairing, or in any candidate
pairing while decision 1 is open, a row with `trick-relevant` = `y` or `unknown` is
`synthesize`, or the pairing outcome is `synthesize`. It fires in all six pairings: 16
such rows in each of P1, P2 and P5, and 20 in each of P3, P4 and P6, whose pairing outcome
is also `synthesize`. **Work stops here until the operator decides.**

The choices (design record §5):

- **Go:** continue on the reconstruction of the selected pairing. Rows that are
  `transcribe` are transcribed as Documented; the rest are reconstructed, each element
  classed Derived or Estimated. The release may then claim only that it matches published
  curves, not that it is faithful to the CAT22. The studio-trick default can be changed
  here (above).
- **Keep searching:** for new evidence. Clearing the trigger would need a Dolby document
  settling every change point in rows .12-.20, **and** R482 Documented or Derived, the
  compressor AOT values Derived (and, in P1 and P3, the FET selection criterion
  Documented), R502 and R583 established, pins M and S traced, and, for P3, P4 and P6,
  p. 75 read block by block with a legible copy of its compressor sections. A Dolby
  document alone does not clear it; other new evidence can improve evidence classes or
  settle some of these items without clearing it. The full list is above, "What this means
  for decision 2"; the leads are in `unresolved.md`, U24-U26.

What each choice can and cannot change is set out above, "What this means for decision 2".

## Operator decision 3: fitting and held-out curves

From `published-curves.md`: 10 rows, 4 distinct curves, all static gain, none a Cat. 22
measurement, none a frequency-response, phase or timing curve. Republished duplicates
(`same curve as`) are grouped, and a group goes into one set as a whole.

| group | rows (source id, figure) | what it shows | digitizable | set (operator to choose: fitting or held out) |
| --- | --- | --- | --- | --- |
| G1 | pc-01 `src-360-manual` Fig. 4.3 (a); pc-04 `src-361-manual` Fig. 4.3 (a); pc-07 `src-audio-1968-dolby` June 1968 Fig. 3 (a) | encoder (record / compression) transfer sketch; one scale mark per axis; no frequency stated | n | |
| G2 | pc-02 `src-360-manual` Fig. 4.3 (b); pc-05 `src-361-manual` Fig. 4.3 (b); pc-08 `src-audio-1968-dolby` June 1968 Fig. 3 (b) | decoder (playback / expansion) transfer sketch | n | |
| G3 | pc-03 `src-360-manual` Fig. 4.3 (c); pc-06 `src-361-manual` Fig. 4.3 (c); pc-09 `src-audio-1968-dolby` June 1968 Fig. 3 (c) | differential component (side-chain output against input) sketch | n | |
| G4 | pc-10 `src-ew-1969-eargle` Fig. 3 | three curves in one figure: A compression, B expansion, C net; ticks every 10 dB on both axes; A301; no frequency stated | y | |

Two options, on an equal footing; the operator chooses:

- **(a) Name the two sets.** Fill the last column of the table: each group is approved for
  fitting or held out. Only G4 can be digitized; G1-G3 have one scale mark per axis, so
  they constrain shape at best.
- **(b) State that the data is too sparse to hold any out.** The design record §4 then
  applies: the validation report says that no independent check exists.

What bears on the choice:

- What a reconstruction would have to fit depends on decision 1. In P1, P2 and P5, 4 of
  the 11 vocabulary blocks are `transcribe` (.01-.03 and .09; `coverage.md`, as of
  2026-12-09). Whether the other values can be Derived instead has not been tested (U2,
  U4, U6, U7). Until it is, the values that would need fitting there are: the compressor
  AOT parts (Rn01, Rn02, Rn11, Rn12, Rn17 in all four bands, R317 included); the selected
  compressor FETs' parameters (U5); R482; R502; and R583. In P3, P4 and P6 no row is
  `transcribe`, so much more is reconstructed.
- The Cat. 35 tabulated levels at each compressor output (`src-360-manual` p. 61,
  `src-361-manual` p. 67) are quantitative data for the AOT values once their input
  conditions are read (U4). They are not curves, so they are not in the table
  (`published-curves.md`, "Found but not rows"), but with them as fitting data G4 could be
  held out under option (a).
- Without the Cat. 35 route, holding G4 out leaves no digitizable curve to fit to, and
  fitting to G4 leaves none to check against.
- The A301 record-boost figures stated in words (`src-audio-1968-dolby`, June 1968) are
  also not curves. If a reconstruction uses them or the Cat. 35 levels, the hand-off
  requirement below covers them in the same way.
- The 1967 JAES paper is paywalled and not read; any curves it holds are not here (U24).

**Recommendation (the operator decides):** option (a), with G4 held out, if the Cat. 35
input conditions can be read (U4) so the AOT values can be fitted to the tabulated levels;
otherwise option (b). Reason: G4 is the only curve that can check a reconstruction
quantitatively, and the Cat. 35 levels bear more directly on the AOT values than a sketch
of the A301's overall characteristic.

## Hand-off requirement for any reconstruction plan

**Hand-off requirement for any reconstruction plan:** it must log, per reconstructed
value, which curves (source id and figure) informed it. Validation then checks that
nothing it used is in the held-out set.

## What follows

This plan ends here. After the operator's decisions, the next plans are transcription or
synthesis of the selected pairing, simulation, and the acfx research write-up. Each takes
the open questions it needs from `unresolved.md`.
