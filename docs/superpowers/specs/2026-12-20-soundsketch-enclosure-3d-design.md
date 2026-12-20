# SoundSketch in its 125B: a 3D fit model

## Intent

The owner has bare SoundSketch boards on order and is buying the parts to hand
build them into Tayda 125B enclosures drilled to upstream's Tayda template
(`docs/soundsketch/drill/tayda-125B-soundsketch.txt`). Upstream names no panel
hardware, and a 2D comparison already found two parts on our list that do not
fit the template's holes (LED bezel 7.7 mm against a 6.0 mm hole; DC jack
12 mm against 8.1 mm). A flat check cannot answer the rest: whether the board,
hung from its pots, puts the Neutrik jacks level with their side holes, whether
the DC jack body clears the board, whether bushings are long enough to take a
nut through the wall.

So: **a 3D model of the enclosure, drilled to the template, with the board and
every part placed, that measures whether each part mates with its hole, and
exports one STEP the owner imports into Onshape to check independently.**

## Goals

- One STEP assembly: drilled 125B, board, every board-mounted and panel part,
  knobs, Daisy Seed. Opens in Onshape with parts as separate bodies, named by
  designator or role.
- A fit report the owner can read: each check, its measured value, the limit
  it is judged against, and where the limit came from (datasheet page,
  template line, build note).
- Re-runnable from committed sources with one command, so swapping a part
  (bezel, DC jack) and re-checking is cheap.
- Part sets are swappable: the current parts list and the candidate
  replacements (Tayda A-261/A-661 3 mm LED and bezel, A-6729 DC jack) can both
  be modelled and reported.

## Non-goals

- Not a fix to upstream's board or template. Findings are reported; changing
  the template or the part choice is the owner's decision.
- Not a rendering or a presentation model. Cosmetic detail (threads, text,
  knob knurling) is not modelled.
- Not the h7 tooling. `tools/pcb/` (height/volume checks, box view) serves the
  h7 boards' layout data; this does not extend or depend on it.
- Not electrical. Copper, DRC and nets are out of scope.

## Anti-goals (it has failed even if it runs)

- **A pass from a missing dimension.** A part model that leaves out the body
  feature that collides (a DC jack's solder lugs, a pot's anti-rotation tab, a
  jack's nut boss) produces a clean report about a part that does not fit.
  Every built model therefore lists, in its source, which features it has and
  which it omits, and the report repeats the omissions beside that part's
  checks.
- **A check whose limit the model's author chose.** Per `CLAUDE.md`, the agent
  producing an artifact may not author the criteria it is judged by. Limits
  come from datasheets, the template, the build notes, or the owner; each
  carries its citation. A check with no citable limit is reported as a
  measurement with "no limit", never as a pass.
- **Silent skips.** A part with no model, or a check that cannot run, appears
  in the report as unmodelled or not run. It is never absent.
- **Hand-placed parts.** Every board-mounted part's position comes from the
  board file. Panel parts come from the template. No coordinate is typed in
  for a part the board or template already places.

## Constraints

- Board: the fork's `hardware/pcb/Soundsketch.kicad_pcb` via `make soundsketch`
  (`.tools/soundsketch`, gitignored). Board STEP from `kicad-cli pcb export
  step` (KiCad 10.0.5 on the owner's laptop).
- Template coordinates: side, diameter, x, y in mm from each side's centre.
  Side A is the face, B the top end, C and E the long sides. **The builder must
  confirm Tayda's axis directions and side letters from Tayda's own Box Tool
  documentation before relying on them** (sign of y on the face, which way x
  runs on sides C/E and B). `drill-check.py` already shows the face holes match
  the board with y flipped, so the face convention is known; the sides are not.
- The board has no standoffs. It hangs from its pots, toggles and jacks, nutted
  to the walls, so its height in the box follows from the pot bushing
  shoulder resting on the inside face. The model derives board height that way
  and the report shows it.
- Manufacturer STEP files that are committed must be redistributable. Where a
  vendor's terms forbid redistribution, the tool downloads into a gitignored
  cache and the committed source records URL and checksum.
- Python lives where this repo already keeps Python helpers for SoundSketch
  (`docs/soundsketch/scripts/` holds one-offs; a tool with tests belongs under
  `tools/soundsketch/`). build123d goes into a separate environment under
  `.tools/` with pinned versions, installed by a make target, like the other
  pinned tools here.
- Code files 300-500 lines at most; no fallbacks: a missing model or dimension
  throws, naming what is missing.

## Approaches

1. **A build123d script (chosen, on the agent's recommendation; the owner
   said "your recommendation").** Builds the enclosure, cuts the template's
   holes, imports the KiCad board STEP, places manufacturer or datasheet-built
   part models, measures fits, writes one STEP and a report. Re-runs on every
   change. Costs a new pinned Python CAD dependency.
2. **KiCad only.** Attach models to footprints, add the enclosure as a dummy
   footprint. Needs no new tools, but edits the fork's board, gives panel parts
   nothing to hang on, and cannot measure interference.
3. **FreeCAD with KiCad StepUp by hand.** Visual, but not re-runnable; each part
   swap is manual and the checks are whatever someone remembers.

Building in Onshape was excluded: Onshape is the owner's independent check, so
it cannot also be where the model is made.

Part models are **a mix (owner's choice)**: manufacturer STEP where one
exists, a model built from datasheet dimensions where not, each labelled with
its source in the model and the report.

## What it checks

Each check names its limit's source. The builder may add checks; none may be
dropped without the owner.

1. **Interference:** no two solids overlap (part vs enclosure, part vs part,
   part vs board), beyond declared contacts (a nut on a wall, a bushing through
   its hole, a pot shoulder on the inside face).
2. **Hole alignment:** each part axis (pot, toggle, bezel, footswitch, Neutrik
   barrel, DC jack) against its hole's centre: offset in mm, against the hole's
   radial clearance (hole radius minus the bushing radius).
3. **Hole size:** bushing or body diameter against the hole diameter, from the
   part's datasheet.
4. **Bushing reach:** thread length beyond the wall's outer face, against the
   nut's thickness (plus washer where the part ships one).
5. **Board height consistency:** the board height set by the pots against the
   height each other board-mounted part needs to meet its hole (toggles on the
   face; Neutrik jacks on sides C and E). Report the spread.
6. **DC jack clearance:** jack body and lugs to the board and its tallest
   parts (build notes steps 6-7 say this is tight).
7. **Lid clearance:** the tallest thing on the board's underside (Daisy Seed on
   its sockets, relays, electrolytics if any) to the enclosure's open side,
   with the lid's own thickness.
8. **Knob clearance:** knob to knob and knob to toggle lever, in plan.

## Outputs

- `build/soundsketch-enclosure/<part-set>/soundsketch-125B.step` (regenerated,
  not committed: it is derived).
- `build/soundsketch-enclosure/<part-set>/fit-report.md`: the checks above, a
  table per part, unmodelled parts and omitted features listed.
- A committed copy of the report for the part set the owner orders from, beside
  the parts lists in `docs/soundsketch/`, so the record of what was checked
  survives a clean build directory.

## Left to the builder

- build123d vs CadQuery (both OpenCascade; build123d was the proposal).
- The enclosure: built from Tayda's published dimensions, or Hammond 1590N1
  STEP if its outline matches Tayda's 125B within a stated tolerance. Either
  way, wall thickness and inside draft are datasheet values, cited.
- Which manufacturer STEPs exist and are redistributable; which parts are
  built from datasheets.
- Module layout and test strategy, within the repo's rules (TDD; the
  geometry checks get tests on hand-made fixtures where a known overlap or
  offset must be reported).
- How the owner selects a part set (a file per set is the obvious form).
