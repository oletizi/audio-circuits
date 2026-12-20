# SoundSketch in its 125B: a 3D fit model

## Intent

The owner has bare SoundSketch boards on order and is buying parts to hand
build them into Tayda 125B enclosures drilled to upstream's Tayda template
(`docs/soundsketch/drill/tayda-125B-soundsketch.txt`). Upstream names no panel
hardware, and a flat comparison already found two parts on our list that do not
fit the template (LED bezel 7.7 mm against a 6.0 mm hole; DC jack 12 mm against
8.1 mm). A flat check cannot say whether the board, hung from its jacks, brings
the pots and toggles to the face, whether the DC jack clears the board, or
whether the lid closes over the Daisy Seed.

So: **a 3D model of the enclosure, drilled to the template, with the board and
every part placed, that measures how each part meets its hole, and exports one
STEP the owner imports into Onshape to check independently.**

## Starting point: the pedals repository's CAD facility

The pedals repository (`github.com/oletizi/pedals`) already does most of this
for the fuzz pedal. This design brings it here rather than building again, the
way place-and-route was brought here before
(`docs/superpowers/specs/2026-10-08-agent-authored-boards-design.md`).

**Port from the pedals branch `feature/digital-pedal-platform` at commit
`5b926d0` (owner's decision, 2026-12-20), not from pedals `main`.** That
branch is 305 commits ahead of `main` and unmerged. It carries the facility
below plus two kinds of model with their own checks, and a library of models
that covers several of SoundSketch's parts. Because the branch keeps moving,
the port records `5b926d0` as its source, and anything later taken from that
branch names its own commit.

What `main` already had (`docs/cad.md` there):

- **A pinned CAD environment**: CadQuery 2.8.0 on OpenCascade, an exact
  `cad.lock`, built into `.tools/cad` by a make target, stamped with the lock's
  sha256; the tools refuse an environment built from another lock.
- **`check-model`**: checks a footprint's 3D model against the footprint (every
  through-hole pad has a model pin; the seat is at the expected height;
  datums such as the pot's 20.7 mm mounting face exist), applying KiCad's
  model transform, with a test that compares against `kicad-cli pcb export
  step`.
- **`enclosure.json` per board**: which component of a committed STEP assembly
  is the enclosure, its 3x4 placement matrix into the board's 3D frame, and
  **the fit rules the owner set**: `hole_offset_max_mm`, `wall_gap_mm {min,
  max}`, `allowed_overlaps [{ref, max_mm3, note}]`.
- **`fit_check.py` + `fit.ts`**: export the board with `kicad-cli pcb export
  step`, place the enclosure, find every through-hole in lid and walls, the
  part sitting in each and its axis offset, each wall part's gap to the wall,
  and every part overlapping the enclosure; judge against the fit rules.
- **Renders**: board alone, in a see-through box, in the solid box, and cut
  away, eight views each, on a labelled contact sheet. Rendered from
  render-only copies of the board; the board file is never changed.
- **Models**: generated Alpha RV16AF-42 long-lead pot (datums exact from
  Alpha's datasheet), Same Sky PJ-102A DC jack, Kingbright 5 mm LED, Keystone
  LED spacer, Davies 1510 knob; vendor toggle data for the Dailywell 1M series.
- **Measured NMJ6HCD2 facts** (`docs/superpowers/specs/fuzz-v2-sourcing/research-jacks.md`):
  rear-mounting; the ferrule passes through the wall from outside and screws
  into the jack's threaded nose; nose spigot about 11.1 mm across and 3.0 mm
  long; axis 8.14 mm above the board; ferrule shank 5.79 mm long.

What `5b926d0` adds:

- **Datasheet-generated models with checked dimensions** (`tools/cad/generated.ts`):
  each model's key dimensions are read back from its STEP and compared with a
  cited datasheet number. This covers parts that have no footprint, which
  `check-model` cannot reach: exactly SoundSketch's panel parts.
- **Simple one-piece companions** (`tools/cad/simple.ts`): a single closed
  solid per part, whose bounding box must match its detailed model's and never
  be smaller. These are what Onshape handles well.
- **`h7-platform/mechanical/step/`: 44 model files collected for Onshape,**
  each with its source, fetch date and licence note in the README. Among them:
  - Neutrik NMJ6HCD2 (SamacSys);
  - Alpha RV16AF-41, generated from Alpha's datasheet. Its row is
    RV16AF-41-15R1-B100K-30H4; our Tayda pot is RV16AF-41-15R1-B10K, so the
    builder confirms the shaft and body are the same before reusing it;
  - Electrosmith Daisy Seed Rev7 (manufacturer), with simple pins-down and
    pins-up versions. **SoundSketch takes the Seed3**, so the builder confirms
    its outline and pin length against the Rev7 model or models the Seed3;
  - Kingbright 5 mm LED, Davies knob, Samtec and Mill-Max header models;
  - Hammond 1590BB and 1590BBS enclosures from Hammond, and a blank board
    sized to the 1590BB: the pattern for the 125B (Hammond 1590N1).
- Not SoundSketch's parts, but patterns: Same Sky PJ-057AH and PJ-102A DC
  jacks, Omron G6K-2F-Y relay.

Most of those files show "no licence" in that README. Committing a copy here
follows the same rule as any vendor model (see "Left to the builder").

## Goals

- One STEP assembly: drilled 125B, board, every board-mounted and panel part,
  knobs, Daisy Seed. Opens in Onshape with parts as separate, named bodies.
- A fit report: each check, the measured value, the limit and where the limit
  came from. Unmodelled parts and omitted model features are listed.
- Re-runnable from committed sources with one command, so swapping a part
  (bezel, DC jack) and re-checking is cheap.
- Part sets are selectable: the current parts list and the candidate
  replacements (Tayda A-261/A-661 3 mm LED and bezel, A-6729 DC jack) can both
  be modelled and reported.
- The ported facility works for this repository's own boards afterwards (the
  mandate in `CLAUDE.md` is many circuits; SoundSketch is the first user, not
  the only one).

## Non-goals

- Not a fix to upstream's board or template. Findings are reported; changing
  the template or the part choice is the owner's decision.
- Not a presentation model. Threads, text and knurling are not modelled.
- Not electrical. Copper, DRC and nets are out of scope.
- Not a merge with `tools/pcb/`'s flat height and volume checks for the h7
  boards. Whether those should later move onto this facility is a separate
  question, left open.

## Anti-goals (it has failed even if it runs)

- **A pass from a missing dimension.** A model that leaves out the feature
  that collides (a DC jack's lugs, a pot's anti-rotation tab, a jack's
  rear boss) gives a clean report about a part that does not fit. Every built
  model lists, in its generator, which features are exact (with datasheet
  page), which approximate, and which omitted; the report repeats the
  omissions beside that part.
- **A limit the model's author chose.** Per `CLAUDE.md`, the agent producing
  an artifact may not author its acceptance criteria. Fit rules live in
  `enclosure.json` and are the owner's; a check with no owner-set or
  datasheet limit is reported as a measurement with "no limit", never a pass.
- **Silent skips.** A part with no model, or a check that cannot run, appears
  in the report as unmodelled or not run.
- **Hand-placed parts.** Board-mounted parts take x/y from the board file.
  Panel parts take position from the template. No coordinate is typed in that
  the board or template already gives.

## What comes over, and what is SoundSketch's own

**Ported, adapted to this repository's conventions** (bun test; imports per
this repo's `CLAUDE.md`; the file-length limit):

- the CAD environment: `cad.lock` and its make target, `env`, `acquire`;
- `check-model`, `footprint`, `models`, `step_geometry.py`, the
  KiCad-reference test;
- `enclosure`, `enclosure_to_board.py`, `fit`, `fit_check.py`;
- the renderer and contact sheet;
- `generated` and `simple`, with their tests;
- the models SoundSketch needs, from `h7-platform/mechanical/step/` and their
  generators: the NMJ6HCD2, the RV16AF-41 pot, the Daisy Seed, the LED, the
  knob, the headers. Each is a model of the part actually ordered, or the
  difference is checked and recorded (pot value and shaft; Seed3 against
  Rev7).

**New for SoundSketch:**

1. **The enclosure is generated, not drawn in Onshape.** The fuzz's enclosure
   came from the owner's Onshape assembly. Here a CadQuery generator builds
   the 125B from Tayda's published dimensions (wall and lid thickness, inside
   corner radii, draft where published, each cited) and cuts the template's 18
   holes. Hammond's 1590N1 STEP may be used instead if its outline matches
   Tayda's 125B within a tolerance the report states.
2. **The template is read as data.** The builder must confirm Tayda's side
   letters and axis directions from Tayda's Box Tool documentation before
   relying on them. Known: side A is the face, and its holes match the board
   with board y flipped (`docs/soundsketch/scripts/drill-check.py`). Not yet
   confirmed: which way x and y run on sides B, C and E, and where each side's
   origin is.
3. **Panel parts placed from the template.** The DC jack, footswitches and LED
   bezels are wired or loose, not on the board, so the facility's
   "everything is a footprint model" path does not reach them. Each is placed
   on its template hole, seated on the wall per its datasheet.
4. **Models for the fork's footprints, applied to a render-only copy of the
   board** (the fork's board file is never edited): pots, toggles, Neutrik
   jacks, LEDs, Daisy sockets and the Daisy Seed. The fork's toggle footprint
   points at a `Toggle_SW_Blue_R0.step` that does not exist here.
5. **The board's frame is inverted relative to the fuzz.** On SoundSketch the
   pots and LEDs are on the board's back (B.Cu) and face the enclosure's face;
   the facility assumes parts on the top facing the lid. The port must handle
   both, tested on each.
6. **Mounting side by hole, not by footprint layer.** The toggles' footprints
   are on F.Cu, but the toggles pass through the face beside the pots (build
   notes step 4). A THT part takes its side from the wall its hole is in; the
   report lists every part where that differs from the footprint's layer.

## How the board sits

From `build-notes.txt`: the board goes in with pots and toggles loose, the
four jack ferrules are tightened, and only then are the pots, toggles and LEDs
soldered. **So the jacks set the board's position**: each jack's front face
bears on its side wall's inner face, its axis on the side hole's axis. The
pots, toggles and LEDs then take up the gap on their leads.

This differs from the fuzz, where the pot holds the board. Two consequences:

- the template's side holes are 12.5 mm against the jack's ~11.1 mm spigot and
  Neutrik's recommended 11.4 mm hole, so the spigot enters the hole with about
  0.7 mm play each side and nothing centres the jack; the model places the jack
  on the hole axis and reports the play;
- the pots, toggles and LEDs are checked for **lead reach**: does each part's
  mounting face reach the inside of the face while its pins still pass through
  the board by the datasheet's minimum.

## What it checks

1. **Overlap**: every part's solid against the enclosure and against every
   other part. Allowed overlaps are only those listed in `enclosure.json`
   (owner-set, each with a note), as on the fuzz.
2. **Hole alignment**: each part's axis against its hole's centre, against
   `hole_offset_max_mm`.
3. **Hole size**: bushing or body diameter against hole diameter, from the
   part's datasheet.
4. **Bushing reach**: thread length beyond the wall's outer face, against nut
   thickness plus washer where supplied (datasheet).
5. **Jack seating**: the jack's front against the inner wall (`wall_gap_mm`),
   and the ferrule's thread engagement through the wall (5.79 mm shank,
   wall thickness from the enclosure source).
6. **Lead reach**: pots, toggles and LEDs, per "How the board sits".
7. **DC jack clearance**: body and lugs to the board and its tallest parts.
8. **Lid clearance**: the tallest part on the board's lid side (the Daisy Seed
   on its sockets) to the lid's inner face.
9. **Knob clearance**: knob to knob, knob to toggle lever, in plan.

Checks 7-9 have no datasheet limit. Their limits are the owner's to set in
`enclosure.json`; until he does, they report the measurement with "no limit".

## Fit rules: proposed starting values, for the owner

The fuzz's `enclosure.json` (owner-set) used `hole_offset_max_mm` 0.5 and
`wall_gap_mm` 0.8-1.2. The wall gap there encoded the fuzz's design (jack
front 1 mm clear of the wall so the board slides in); here the jacks are
pulled against the wall, so the gap is 0 by construction and that rule does
not carry over. **Every value in SoundSketch's `enclosure.json` is the owner's
to confirm before it is used to judge anything.**

## Outputs

- `build/soundsketch-enclosure/<part-set>/soundsketch-125B.step`: the
  assembly, regenerated, not committed.
- `build/soundsketch-enclosure/<part-set>/fit-report.md` and the contact sheets.
- A committed copy of the report for the part set the owner orders from,
  beside the parts lists in `docs/soundsketch/`.

## Open: the owner's

- **Digi-Key or Mouser.** The Daisy sockets and relays differ between the
  order files; socket height decides check 8. Until answered, the Digi-Key
  set is modelled.
- **Limits for checks 7-9, and the fit-rule values above.**

## Left to the builder

- The order of the port (environment and model checks first is the obvious
  start, since everything after depends on them).
- Which manufacturer STEPs exist and may be committed (a vendor's terms may
  forbid redistribution; then the tool downloads into a gitignored cache, and
  the committed source records URL and checksum).
- Module layout and tests, within the repository's rules (TDD; geometry checks
  get fixtures where a known overlap or offset must be reported).
- How a part set is selected (a file per set is the obvious form).
