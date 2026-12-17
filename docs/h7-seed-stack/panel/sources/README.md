# Sources for the h7 Seed stack panel standard

h7 Seed stack plan 3, Task 1 (`docs/superpowers/plans/2026-12-16-h7-seed-stack-3-panel.md`). Every figure in
`circuits/h7-seed-stack/panel/case.ts` cites one of the entries below by its id. No copy of any page is kept here: each
is the publisher's copyright. Instead, this file records the URL, the fetch date, the sha256 of the bytes fetched, and the
exact words or figures read, so a later reader can fetch again and compare.

## doepfer-a100m

- URL: https://www.doepfer.de/a100_man/a100m_e.htm ("A-100 Construction Details", Doepfer Musikelektronik)
- Fetched 2026-12-16, sha256 `c55e9260b4417e68acde99b2a35b61eb6070541a86cca980b5c3488ee7faf036` (30,723 bytes).
- Read, verbatim:
  - *"Consequently the final height is 128.5 mm for all A-100 front panels. Their width is measured in HP (HP =
    horizontal pitch, 1 HP = 5.08 mm or 1/5 inch or 1/5")."*
  - *"The actual width of a front panel is a few tenth of a mm less than the calculated value (i.e. multiple of 5.08 mm
    resp. multiple of 1/5") to have a little bit tolerance to assemble the panels."*
  - *"For the front panels up to 10 HP two mounting holes are sufficient (one below, one above). From 10/12 HP usually
    four mounting holes are used. The horizontal distance of the mounting holes has to be a multiple of the HP grid, i.e.
    a multiple of 5.08 mm resp. 1/5" (= N x 5.08 in the sketch below)."*
  - *"To assemble the modules in the frame M3x6 oval-head screws with cross recess (DIN7985) are used. The front panels
    are made of 2 mm anodized aluminium."*
  - *"The rack system has a usable width of 84 HP (= 426.4 mm)."*
  - Table 1, "Position of the mounting holes and front panel width in HP and mm", HP / calculated mm / actual mm:
    1 / 5.08 / 5.00; 1.5 / 7.62 / 7.50; 2 / 10.16 / 9.80; 4 / 20.32 / 20.00; 6 / 30.48 / 30.00; 8 / 40.64 / 40.30;
    10 / 50.80 / 50.50; 12 / 60.96 / 60.60; 14 / 71.12 / 70.80; 16 / 81.28 / 80.90; 18 / 91,44 / 91,30 (the page's own
    decimal commas); 20 / 101.60 / 101.30; 21 / 106.68 / 106.30; 22 / 111.76 / 111.40; 28 / 142.24 / 141.90;
    42 / 213.36 / 213.00.

## doepfer-a100fp

- URL: https://www.doepfer.de/a100_man/A100FP.gif, the sketch the page above refers to as "the sketch below".
- Fetched 2026-12-16, sha256 `4d75b744d9f085241aad1b1014748b63eb8e3f0619c2e67d8953272ae9e78ec6` (GIF, 240 x 500).
- Read from the sketch (its origin at the panel's bottom-left corner, y up): panel height 128.5; hole centres 3.0 above
  the bottom edge and at 125.5 (3.0 below the top edge); the left holes 7.5 from the left edge; the right holes N x 5.08
  to the right of the left holes; hole diameter "d = 3.2 mm".

## sdiy-eurorack

- URL: https://sdiy.info/wiki/Eurorack (Synth DIY Wiki)
- Fetched 2026-12-16, sha256 `c52485046d8b372886497a2fe6cc88217ccddf41db61d5b6fd6cd473b9ef2913` (49,163 bytes).
- Read, verbatim: *"The Doepfer standard is 128.5 mm. [3] While the Doepfer standard for panel thickness is 2 mm [3]
  (approximately 5/64"), panels will be anywhere from 1/16" to 1/8" thick, and most often made out of anodized
  aluminum."* A second source for the thickness; it cites Doepfer for both figures.

## fasteners-din7985

- URL: https://www.fasteners.eu/standards/DIN/7985/ ("DIN 7985 - Cross recessed raised cheese head screws"; current norm
  DIN EN ISO 7045).
- **Not saved and not hashed: the site refuses scripted downloads** (a `curl` fetch on 2026-12-16 returned a browser
  verification page). The figures were read on 2026-12-16 through a web-fetch tool by a delegated agent, and are
  **relayed, not checked by this writer against the page**: for M3, head diameter dk "nominal = max." 6, min 5.7; head
  height k max 2.52. The agent noted the page's table was flattened in its copy, and the M3 column was taken as the fourth
  of ten. One source only; a manufacturer's data sheet would settle it. The figure sets only the front keep-out around
  each mounting slot.

## Already in this repository

- The rail aperture behind the panel, 108 mm: `EURORACK_PANEL_SIDE_MM` in `circuits/h7-seed-bench/layout/outline-size.ts`,
  the bench spec's ruling 8 (`docs/superpowers/specs/2026-12-05-h7-seed-bench-board-design.md`) from Elby Designs'
  mechanical specification and the SDIY wiki, under the owner's G335.
- The panel parts' thread and hardware figures used to check the thickness: `docs/h7-seed-stack/decisions.md`
  CR-STACK-PANEL-PARTS (Bourns PTV09 REV. 01/25 p. 3; NKK MB2000 catalogue C76).
- The owner's case: standard Eurorack mounting and a standard panel thickness, `docs/known-gaps.md` G353.

## Panel parts (plan 3 Task 3)

`circuits/h7-seed-stack/panel/part-fronts.ts` cites the entries below. Each was fetched on 2026-12-16 unless it says
otherwise, and read by this writer from the bytes whose sha256 is given, except where an entry says the figures are relayed.

## amphenol-cat-audio

- URL: https://www.amphenol-sine.com/pdf/catalog/CAT-AUDIO.pdf (Amphenol Australia, Entertainment Interconnect
  Catalogue, Jacks Technical Data Rev 7 - 04/2023).
- sha256 `a53539ee324f8254d98fcad78216f92095589a3a5cf4ceb41e3b16c1ec1d4082`.
- p. 132, ACJS-MV row: body 16 [.630"] square, 24 [.945"] long, and 7 [.276"] from the body's front face to the end of
  the thread. **No nut, washer or thread size is printed in the row, nor anywhere else in the catalogue for this part**
  (pp. 129-138 were searched; p. 137 gives only the nut's material, brass).
- p. 129, ACJS-MV35 row: body 16 [.620"] square, 24 [.939"] long, 4 [.159"] from the body's front face to the end of the
  thread; "METAL WASHER 13x0.35mm THICK" drawn 13 [0.51"] across; "M6x0.5 METAL NUT 2.5mm THICK" drawn 10 [0.39"] across
  in side view (whether across flats or corners is not said).
- p. 133, panel cut-outs, front view: ACJS-MV "ø9.5 [ø.374"]"; ACJS-MV-35-3 ">ø6 [.236"]".
- p. 135, the PCB footprint both series share, about the panel cut-out's centre line (read for plan 1 and drawn in
  `circuits/h7-seed-stack/footprints.ts`).

## samesky-pj-011a

- URL: https://www.sameskydevices.com/product/resource/pj-011a.pdf (date 08/10/2026, rev 1.09). The server regenerates the
  file, so this fetch hashes differently from plan 1's: sha256
  `a56d05e495681025f57ed909cde76f2c598ebca2ad577cf22c39b3e871f78334`.
- p. 2, mechanical drawing: thread M13*P1.0, 9.00 +-0.2 long; flange ø15.80 +-0.2, 2.00 +-0.1 thick, behind the thread;
  13.00 +-0.3 from the thread's end to the housing's back; front view: opening ø6.00 +-0.2 and pin ø2.00, 2.00 +-0.15
  off the housing's centre; NUT: 14.60 across the flats (drawn between the hexagon's vertical flats), 2.50 thick,
  M13*P1.0. No panel cut-out is printed.

## bourns-ptv09

- URL: https://www.bourns.com/docs/Product-Datasheets/PTV09.pdf (PTV09 Series REV. 01/25), sha256
  `411cdb6a62e61f9c5bc2df76ed64ee21d7bcfbee035c1ba36beff08c43f28558`, the same bytes plan 1 cites.
- p. 3, PTV09A-6: M9 x 0.75 bushing, 5.0 of thread; front view body 10.0 wide, 5.5 from the shaft centre to the top edge
  and 6.5 from it to the pin edge; pins 7.0 +-0.3 behind the shaft centre in side view, on a 5.0 span (2.5 pitch).
  Mounting Hardware: hex nut M9 x 0.75, 11.0 +-0.5 across the flats, 2.0 +-0.2 thick; washer ø15.0 +-1.0 OD, 0.4 thick.
  No panel cut-out is printed.

## kingbright-wp7113id

- URL: https://www.kingbrightusa.com/images/catalog/SPEC/WP7113ID.pdf (Spec No DSAF0012, Rev No V.14A, 01/08/2026), sha256
  `b5bb33f69c13fd92ab6d47a8fd71168b6e7ee685139c8f381957aeea9286c9da`.
- p. 1, package dimensions: lens ø5 (0.197), flange ø5.9 (0.232), 8.6 (0.339) tall, leads 27 min, 2.54 apart; tolerance
  +-0.25 unless noted. No panel hole is printed.

## neutrik-20006447

- URL: https://www.neutrik.com/media/20236/download/2D%20PDF%20NAUSBC-5G.pdf?v=1 ("2D PDF NAUSBC-5G", linked from
  https://www.neutrik.com/en/product/nausbc-5g), drawing ID 20006447, ST-NAUSBC-5G-FL*, article NAUSBC-5G-FL10, approved
  16.04.2025, status Released. sha256 `b50a770ae3de852f09e9e7fa9327f13564aa069f56ec23c557b729ff23431543`.
- Front view: flange 26 +-0.3 wide, 31 +-0.3 tall; screw holes 19 +-0.2 apart across and 24 +-0.2 apart up, at the
  top-left and bottom-right corners. Side view: 29.4 +-0.3 from the panel face to the back of the body. "Panel cut out
  (rear side)": a **round** hole ">=ø24" and two holes ">=ø3.2", 19 +-0.1 across and 24 +-0.1 up, at the top-right and
  bottom-left as seen from the rear, which is the top-left and bottom-right from the front. The cut-out has no flat.

## neutrik-nausbc-5g

- URL: https://www.neutrik.com/en/product/nausbc-5g.pdf, sha256
  `aa1dac3210deafe5ccec6a4e1b0b40c031fb747d9382eb182ecfb3ed65d95767` (the page date is the download date).
- p. 1: "Rugged D-shape panel mount design (front- and rear-mount capable)"; FL10 is the 10 cm fly-lead.

## nkk-mb2000

- URL: https://www.nkkswitches.com/pdf/MB2000Bushing.pdf (catalogue dated 05/07/21). **Could not be fetched again on
  2026-12-16**: the URL now returns NKK's MBN series product page (HTML), and `/pdf/MB2000.pdf` and the MB2011SS1G03
  product page return 404. The figures below were read for plan 1 Task 2 and are **relayed from that record**
  (`docs/h7-seed-stack/decisions.md`, CR-STACK-PANEL-PARTS), not re-checked: C76 bushing S1, 1/4-40, panel up to 3.9 with
  the standard hardware, cut-out 6.5; C77 terminals 03, 3, 2, 1 in line at 4.7; C78 body 7.9 x 13.0, case 21.0 behind the
  bushing's 8.5. **The nut's size and the cap's diameter were never recorded**, so the button's front envelope has no
  source. That NKK's old catalogue address now serves the MBN series may mean the MB2000 is superseded; not checked.

## mc

- `docs/h7-platform/mechanical-and-controls.md` (in this repository), line 279: "8 between 19 mm knobs"; the knob is
  19 mm across.

## Stack boards (plan 4 Task 1)

### samtec-f226

- URL: https://suddendocs.samtec.com/catalog_english/esq_th.pdf (Samtec "ELEVATED SOCKETS (2.54 mm) .100" PITCH • ESW/ESQ
  SERIES", sheet F-226 Rev 16JUN26). It supersedes F-212, the sheet CR-STACK-BUS read.
- Fetched 2026-12-16, sha256 `a2145f4fcc571903cbcda85e4009a787f5a04f0f141c1e158b55e96267ad55b8`.
- Read verbatim, from the text layer and the rendered page:
  - LEAD STYLE table, row *"– 14 | – 39 | (12.19) .480 | (11.05) .435"*, the columns headed STANDARD INSERTION FORCE,
    LOW INSERTION FORCE, A, B.
  - The figure: B is dimensioned from the socket's top down to the seating plane on the board, and A from the seating
    plane down to the tail's tip.
  - SPECIFICATIONS: *"Insertion Depth: (3.68 mm) .145" to (6.35 mm) .250""*; *"Current Rating (ESQ/TSW): 5.7 A per pin
    (2 pins powered)"*.
  - Tail: *"ESQ (0.64) .025 SQ"*.
  - *"NO. PINS PER ROW 01 thru 36"*.
  - APPLICATIONS: *"PC/104 J1/P1 'Stackthrough' Connectors … Standard Insertion Force ESQ-132-14-G-D"* and *"PC/104
    J2/P2 'Stackthrough' Connectors … Standard Insertion Force ESQ-120-14-G-D"*.
- **Not stated on the sheet:**
  - a recommended PCB hole or pad;
  - a stacking height;
  - a current rating for ESQ mated with ESQ.

### ti-lm2940 (re-fetched for G357)

- URL: https://www.ti.com/lit/ds/symlink/lm2940-n.pdf (SNVS769J, March 2000, revised December 2014; 46 pages).
- Fetched 2026-12-16, sha256 `54cf633a44bf454569065b4b495c4236c298ea43bbe804adcd0e038fb91b2e29`. The bench's registry
  (`circuits/h7-seed-bench/layout/sources.ts`) cites the same document.
- Read: p. 41, MECHANICAL DATA NDE0003B. The drawing is an image, rendered and read.
  - Side view: *"0.175-0.185 [4.45-4.70]"* from the seating plane (the tab's back) to the body's top.
  - The leads leave at *"0.105 [2.67]"* above the seating plane.
  - Leads are *"0.525-0.555 [13.34-14.10]"* past the body, on *"0.090-0.110 [2.29-2.79]"* centres.

### vishay-s-series (re-fetched for G357)

- URL: https://www.vishay.com/docs/28515/sseries.pdf (Document 28515, revision 08-Sep-2025).
- Fetched 2026-12-16, sha256 `0c59bbf293be025d2bc839d168e60f1031709a9c24c0b1990c4cd32a3f0af177`.
- Read:
  - p. 4: *"S472#47Z5UP6###R"*, diameter 12.0, thickness 4.5 (mm max.).
  - p. 2, LEAD CONFIGURATION K: *"SH = 4.8 mm max."*.
  - p. 2, ordering code: *"6 = 0.60 mm"* lead diameter, *"7 = 7.5 mm"* lead spacing.

### kemet-c1049-goldmax300-c0g

- URL: https://www.tti.com/content/dam/tti-commons/supplier/kemet/doc/kemet-goldmax-300-commercial-c0g-mlccs-datasheet-specifications-ap.pdf
  (KEMET C1049_GOLDMAX_C0G, 8/5/2025, as hosted by TTI).
- Fetched 2026-12-16, sha256 `ecc79ebedafb9b412d22d85110cba6fdb6b2ffa056ca18110176caa20287d9dc`.
- Read, p. 3:
  - The Outside Kink figure lists C326. In it, H is dimensioned from the seating plane, below the kink, to the body's top.
  - The table row for size 326: *"0.200 (5.08)"* L, *"0.300 (7.62)"* H, *"0.125 (3.18)"* T, *"0.200 (5.08)"* LL min.

### kemet-c326c161fag5ta-spec

- URL: https://search.kemet.com/download/specsheet/C326C161FAG5TA (KEMET's generated spec sheet for the part; the page
  says *"Generated 12/17/2026"*, so a later fetch may hash differently).
- Fetched 2026-12-16, sha256 `1df21b0602cf6e640d7c53166f8baa7928c77287e6f086f67c1f37443a87c7fe`.
- Read: *"L 5.08mm MAX"*, *"H 7.62mm MAX"*, *"T 3.18mm MAX"*, *"S 2.54mm +/-0.78mm"*, *"LL 5.08mm MIN"*, *"E 5.08mm NOM"*.
