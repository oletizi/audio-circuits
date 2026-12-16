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
